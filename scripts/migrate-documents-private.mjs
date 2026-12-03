#!/usr/bin/env node
/**
 * Reprise ponctuelle (bloc 12) : passe les justificatifs déjà envoyés de
 * "upload" (public) à "authenticated" (privé) chez Cloudinary, puis met à
 * jour user_documents (public_id, types, format ; document_url vidée).
 *
 * À LANCER À LA MAIN, APRÈS la migration
 * supabase/migrations/20261203120000_signup_ref_private_documents.sql.
 *
 * Par défaut : simulation, rien n'est modifié.
 *   node --env-file=.env.local scripts/migrate-documents-private.mjs
 * Exécution réelle :
 *   node --env-file=.env.local scripts/migrate-documents-private.mjs --apply
 *
 * Variables lues : NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.
 *
 * Rejouable : les lignes déjà reprises (cloudinary_public_id renseigné) sont
 * ignorées. Le journal n'affiche que les identifiants de ligne, jamais d'URL.
 */
import { createClient } from '@supabase/supabase-js'
import { v2 as cloudinary } from 'cloudinary'

const APPLY = process.argv.includes('--apply')
const PRIVATE_TYPE = 'authenticated'

const required = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]
const missing = required.filter((k) => !process.env[k])
if (missing.length) {
  console.error(`Variables manquantes : ${missing.join(', ')}`)
  process.exit(1)
}

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
})

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

/**
 * https://res.cloudinary.com/<cloud>/<resource>/upload/[s--sig--/][v123/]<public_id>[.<ext>]
 * Pour une image, l'extension est le format ; pour un fichier "raw", elle
 * fait partie du public_id.
 */
function parseCloudinaryUrl(url) {
  const match = /^https?:\/\/res\.cloudinary\.com\/[^/]+\/(image|raw|video)\/upload\/(?:s--[^/]+--\/)?(?:v\d+\/)?(.+)$/.exec(
    url ?? ''
  )
  if (!match) return null
  const resourceType = match[1]
  const path = decodeURIComponent(match[2].split('?')[0])
  if (resourceType === 'raw') {
    const dot = path.lastIndexOf('.')
    return { resourceType, publicId: path, format: dot > 0 ? path.slice(dot + 1).toLowerCase() : null }
  }
  const dot = path.lastIndexOf('.')
  return dot > 0
    ? { resourceType, publicId: path.slice(0, dot), format: path.slice(dot + 1).toLowerCase() }
    : { resourceType, publicId: path, format: null }
}

async function main() {
  console.log(APPLY ? 'Mode EXÉCUTION : Cloudinary et la base vont être modifiés.' : 'Mode SIMULATION : rien ne sera modifié.')

  const { data: rows, error } = await supabase
    .from('user_documents')
    .select('id, document_url, cloudinary_public_id')
    .is('cloudinary_public_id', null)
    .not('document_url', 'is', null)

  if (error) {
    console.error('Lecture de user_documents impossible (migration appliquée ?)', error.message)
    process.exit(1)
  }

  console.log(`${rows.length} justificatif(s) à reprendre.`)
  let done = 0
  let failed = 0

  for (const row of rows) {
    const parsed = parseCloudinaryUrl(row.document_url)
    if (!parsed) {
      failed++
      console.error(`[${row.id}] URL non reconnue (pas une URL Cloudinary "upload"), ignorée.`)
      continue
    }

    if (!APPLY) {
      console.log(`[${row.id}] serait passé en ${PRIVATE_TYPE} (${parsed.resourceType}, format ${parsed.format ?? 'inconnu'}).`)
      continue
    }

    try {
      // Même public_id, type de livraison changé ; invalide le cache CDN de l'ancienne URL publique.
      const result = await cloudinary.uploader.rename(parsed.publicId, parsed.publicId, {
        resource_type: parsed.resourceType,
        type: 'upload',
        to_type: PRIVATE_TYPE,
        invalidate: true,
      })

      const { error: updateError } = await supabase
        .from('user_documents')
        .update({
          cloudinary_public_id: result.public_id ?? parsed.publicId,
          cloudinary_resource_type: parsed.resourceType,
          cloudinary_delivery_type: PRIVATE_TYPE,
          cloudinary_format: result.format ?? parsed.format,
          document_url: null,
        })
        .eq('id', row.id)

      if (updateError) {
        // Le fichier est déjà privé : relancer le script ne le retrouvera pas
        // en "upload". Mise à jour manuelle de la ligne à faire.
        failed++
        console.error(`[${row.id}] Fichier passé en privé mais base NON mise à jour : ${updateError.message}`)
        console.error(`         À corriger : cloudinary_public_id = ${parsed.publicId}, resource_type = ${parsed.resourceType}`)
        continue
      }
      done++
      console.log(`[${row.id}] OK`)
    } catch (err) {
      failed++
      console.error(`[${row.id}] Échec Cloudinary : ${err?.error?.message ?? err?.message ?? String(err)}`)
    }
  }

  console.log(APPLY ? `Terminé : ${done} repris, ${failed} en échec.` : `Simulation terminée (${failed} non reconnu(s)).`)
  process.exit(failed > 0 ? 2 : 0)
}

main()

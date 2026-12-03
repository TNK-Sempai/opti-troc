/**
 * Justificatifs privés (bloc 12). Serveur uniquement : utilise le secret API.
 *
 * - Envoi : signé côté serveur, type "authenticated", dossier inchangé. Le
 *   navigateur n'envoie que le fichier, le reste est imposé par la signature.
 * - Lecture : URL de téléchargement signée, valable 10 minutes, générée à
 *   chaque affichage dans l'admin. Aucune URL publique n'est enregistrée.
 *
 * Les photos d'annonces et les logos restent publics (lib/cloudinary/client-upload.ts).
 */
import { v2 as cloudinary } from 'cloudinary'

if (typeof window !== 'undefined') {
  throw new Error('lib/cloudinary/private-documents est réservé au serveur')
}

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
  secure: true,
})

/** Même dossier qu'avant le bloc 12. */
export const OFFICIAL_DOCUMENTS_FOLDER = 'opti-troc/pending-validation/documents'
export const PRIVATE_DELIVERY_TYPE = 'authenticated'
/** Durée de validité d'un lien de lecture. */
export const SIGNED_URL_TTL_SECONDS = 10 * 60

export interface SignedUploadParams {
  cloudName: string
  apiKey: string
  timestamp: number
  signature: string
  folder: string
  type: typeof PRIVATE_DELIVERY_TYPE
}

/** Paramètres signés d'un envoi (valables une heure côté Cloudinary). */
export function signOfficialDocumentUpload(): SignedUploadParams {
  const timestamp = Math.round(Date.now() / 1000)
  const params = { folder: OFFICIAL_DOCUMENTS_FOLDER, timestamp, type: PRIVATE_DELIVERY_TYPE }
  const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET!)
  return {
    cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    timestamp,
    signature,
    folder: OFFICIAL_DOCUMENTS_FOLDER,
    type: PRIVATE_DELIVERY_TYPE,
  }
}

export interface PrivateDocumentRef {
  publicId: string
  resourceType: 'image' | 'raw'
  deliveryType: typeof PRIVATE_DELIVERY_TYPE
  format: string | null
}

/**
 * Contrôle d'une référence renvoyée par le navigateur après envoi : dossier
 * attendu, type privé, et existence réelle du fichier chez Cloudinary.
 */
export async function verifyOfficialDocument(input: unknown): Promise<PrivateDocumentRef | null> {
  if (!input || typeof input !== 'object') return null
  const { publicId, resourceType } = input as Record<string, unknown>
  if (typeof publicId !== 'string' || !publicId.startsWith(`${OFFICIAL_DOCUMENTS_FOLDER}/`)) return null
  if (resourceType !== 'image' && resourceType !== 'raw') return null
  try {
    const resource = await cloudinary.api.resource(publicId, {
      resource_type: resourceType,
      type: PRIVATE_DELIVERY_TYPE,
    })
    return {
      publicId,
      resourceType,
      deliveryType: PRIVATE_DELIVERY_TYPE,
      format: typeof resource.format === 'string' ? resource.format : null,
    }
  } catch (error) {
    console.error('[verifyOfficialDocument] Fichier introuvable chez Cloudinary', {
      publicId,
      message: error instanceof Error ? error.message : String(error),
    })
    return null
  }
}

export interface StoredDocument {
  document_url: string | null
  cloudinary_public_id?: string | null
  cloudinary_resource_type?: string | null
  cloudinary_delivery_type?: string | null
  cloudinary_format?: string | null
}

export interface DocumentView {
  /** Lien de lecture (signé et limité à 10 minutes pour un justificatif privé). */
  url: string
  isPdf: boolean
  /** Justificatif encore public (envoi d'avant le bloc 12, script de reprise pas lancé). */
  legacyPublic: boolean
}

/** Lien de lecture d'un justificatif, généré à chaque affichage (admin seulement). */
export function documentViewUrl(doc: StoredDocument): DocumentView | null {
  if (doc.cloudinary_public_id) {
    const resourceType = doc.cloudinary_resource_type || 'image'
    const format = doc.cloudinary_format || ''
    const url = cloudinary.utils.private_download_url(doc.cloudinary_public_id, format, {
      resource_type: resourceType,
      type: doc.cloudinary_delivery_type || PRIVATE_DELIVERY_TYPE,
      expires_at: Math.round(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS,
    })
    return { url, isPdf: format.toLowerCase() === 'pdf' || resourceType === 'raw', legacyPublic: false }
  }
  if (doc.document_url) {
    const lower = doc.document_url.toLowerCase()
    return { url: doc.document_url, isPdf: lower.includes('.pdf') || lower.includes('/raw/'), legacyPublic: true }
  }
  return null
}

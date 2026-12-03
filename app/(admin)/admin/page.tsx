import type { Metadata } from 'next'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { dossiersCopy as c } from '@/lib/copy/admin'
import { DossierView, type PendingProfile } from '@/components/admin/DossierView'
import { documentViewUrl } from '@/lib/cloudinary/private-documents'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: c.metaTitle }

/**
 * Dossiers à valider (bloc 11) : comptes en attente, le plus ancien en
 * premier, fiche du dossier choisi (?dossier=id), décision.
 */
export default async function AdminDossiersPage({
  searchParams,
}: {
  searchParams: Promise<{ dossier?: string; fait?: string }>
}) {
  const params = await searchParams

  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
  if (error) logError('AdminDossiersPage', error)
  const queue = (data ?? []) as PendingProfile[]

  const selected = queue.find((p) => p.id === params.dossier) ?? queue[0] ?? null

  const [authUser, docs] = selected
    ? await Promise.all([
        supabaseAdmin.auth.admin.getUserById(selected.id),
        supabaseAdmin
          .from('user_documents')
          .select('*')
          .eq('user_id', selected.id)
          .eq('document_type', 'official')
          .order('created_at', { ascending: false })
          .limit(1),
      ])
    : [null, null]
  const email = authUser?.data?.user?.email ?? null
  const row = docs?.data?.[0] ?? null
  // Lien de lecture généré à chaque affichage : signé, valable 10 minutes.
  const view = row ? documentViewUrl(row) : null
  const doc = view ? { view, created_at: row?.created_at ?? null } : null
  const done = params.fait === 'valide' ? 'validated' : params.fait === 'refuse' ? 'rejected' : null

  return <DossierView queue={queue} selected={selected} email={email} doc={doc} done={done} />
}

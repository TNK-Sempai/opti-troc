'use server'

import { createClient } from '@/lib/supabase/server'
import { rateLimit } from '@/lib/rate-limit'
import { signOfficialDocumentUpload, type SignedUploadParams } from '@/lib/cloudinary/private-documents'

/**
 * Signature d'envoi du justificatif (bloc 12). Réservée à une session
 * connectée ; 10 signatures par 10 minutes et par compte.
 */
export async function getOfficialDocumentUploadSignature(): Promise<
  { success: true; params: SignedUploadParams } | { success: false; error: string }
> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Non authentifié' }

  const limit = rateLimit(`document-signature:${user.id}`, 10, 10 * 60 * 1000)
  if (!limit.success) return { success: false, error: 'Trop de tentatives. Réessayez dans quelques minutes.' }

  return { success: true, params: signOfficialDocumentUpload() }
}

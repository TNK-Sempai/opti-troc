'use server'

import { supabaseAdmin } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/auth-helpers'
import { revalidatePath } from 'next/cache'
import { messagesCopy } from '@/lib/copy/admin'

/**
 * Actions admin sur les messages de contact (contact_messages).
 *
 * - Clé de service : plus aucune policy sur contact_messages pour anon et
 *   authenticated (lot 1, SEC-01). requireAdmin() est vérifié avant chaque
 *   requête.
 * - Chaque écriture relit les lignes touchées (.select('id')) : aucune ligne
 *   touchée est une erreur, jamais un succès silencieux.
 * - Statuts possibles en base (contrainte contact_messages_status_check) :
 *   new, read, replied. L'archivage ne change pas le statut : il remplit
 *   archived_at, archived_by et archive_expiry.
 */

type ActionResult = { success: true } | { success: false; error: string }

const e = messagesCopy.errors

const VALID_STATUSES = ['new', 'read', 'replied'] as const

/** Résultat d'une écriture : erreur de la base, ou aucune ligne touchée. */
function writeResult(
  action: string,
  messageId: string,
  error: { code?: string; message: string } | null,
  rows: { id: string }[] | null
): ActionResult {
  if (error) {
    console.error(`[admin/messages] ${action} refusé`, { messageId, code: error.code, message: error.message })
    return { success: false, error: e.failed }
  }
  if (!rows || rows.length === 0) {
    console.error(`[admin/messages] ${action} : aucune ligne touchée`, { messageId })
    return { success: false, error: e.notChanged }
  }
  revalidatePath('/admin/messages')
  revalidatePath('/admin', 'layout')
  return { success: true }
}

/** Change le statut d'un message de contact : nouveau, lu ou répondu. */
export async function updateMessageStatus(messageId: string, status: string): Promise<ActionResult> {
  const auth = await requireAdmin()
  if (!auth.success) {
    return { success: false, error: auth.error }
  }

  if (!(VALID_STATUSES as readonly string[]).includes(status)) {
    return { success: false, error: e.invalidStatus }
  }

  const { data, error } = await supabaseAdmin
    .from('contact_messages')
    .update({
      status,
      updated_at: new Date().toISOString(),
      updated_by: auth.userId,
    })
    .eq('id', messageId)
    .select('id')

  return writeResult('Changement de statut', messageId, error, data)
}

/**
 * Archive un message de contact. Conservé 5 ans pour conformité légale
 * (archive_expiry). Un message déjà archivé n'est pas réarchivé.
 */
export async function archiveMessage(messageId: string): Promise<ActionResult> {
  const auth = await requireAdmin()
  if (!auth.success) {
    return { success: false, error: auth.error }
  }

  const now = new Date()
  const expirationDate = new Date(now)
  expirationDate.setFullYear(expirationDate.getFullYear() + 5)

  const { data, error } = await supabaseAdmin
    .from('contact_messages')
    .update({
      archived_at: now.toISOString(),
      archived_by: auth.userId,
      archive_expiry: expirationDate.toISOString(),
      updated_at: now.toISOString(),
      updated_by: auth.userId,
    })
    .eq('id', messageId)
    .is('archived_at', null)
    .select('id')

  return writeResult('Archivage', messageId, error, data)
}

/** Sort un message des archives : il revient dans la liste avec son statut. */
export async function unarchiveMessage(messageId: string): Promise<ActionResult> {
  const auth = await requireAdmin()
  if (!auth.success) {
    return { success: false, error: auth.error }
  }

  const { data, error } = await supabaseAdmin
    .from('contact_messages')
    .update({
      archived_at: null,
      archived_by: null,
      archive_expiry: null,
      updated_at: new Date().toISOString(),
      updated_by: auth.userId,
    })
    .eq('id', messageId)
    .not('archived_at', 'is', null)
    .select('id')

  return writeResult('Désarchivage', messageId, error, data)
}

/**
 * Supprime définitivement un message de contact (spams, ou après
 * expiration des 5 ans). Aucun bouton ne l'appelle aujourd'hui.
 */
export async function deleteMessage(messageId: string): Promise<ActionResult> {
  const auth = await requireAdmin()
  if (!auth.success) {
    return { success: false, error: auth.error }
  }

  const { data, error } = await supabaseAdmin
    .from('contact_messages')
    .delete()
    .eq('id', messageId)
    .select('id')

  return writeResult('Suppression', messageId, error, data)
}

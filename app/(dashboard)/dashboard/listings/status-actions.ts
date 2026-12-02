'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { logError } from '@/lib/logger'
import {
  LISTING_STATUS_ACTIONS,
  availableStatusActions,
  statusActionMessages as m,
  type ListingStatusAction,
} from '@/lib/copy/listing-statuses'

/**
 * Change le statut d'une annonce du vendeur connecté (pause, réservée,
 * vendue, remise en ligne). Contrôle propriétaire : lecture et écriture avec
 * le client de session, filtrées par user_id (RLS « Users can update own
 * listings »). La base garde le dernier mot : le déclencheur
 * enforce_listing_update_rules refuse toute sortie de suspended, banned ou
 * archived, et tient sold_at et reserved_at.
 */
export async function changeListingStatus(
  listingId: string,
  action: ListingStatusAction
): Promise<{ success: true } | { success: false; error: string }> {
  if (!(action in LISTING_STATUS_ACTIONS)) return { success: false, error: m.notAllowed }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Non authentifié' }

  const { data: listing, error: readError } = await supabase
    .from('listings')
    .select('id, status, sold_at')
    .eq('id', listingId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (readError) logError('changeListingStatus.read', readError)
  if (!listing) return { success: false, error: m.notFound }

  if (!availableStatusActions(listing.status, listing.sold_at).includes(action)) {
    return { success: false, error: m.notAllowed }
  }

  const { data: updated, error } = await supabase
    .from('listings')
    .update({ status: LISTING_STATUS_ACTIONS[action].to })
    .eq('id', listingId)
    .eq('user_id', user.id)
    .eq('status', listing.status)
    .select('id')
  if (error) {
    console.error('[changeListingStatus] Mise à jour refusée', {
      listingId,
      action,
      code: error.code,
      message: error.message,
    })
    return { success: false, error: m.error }
  }
  // Statut changé entre la lecture et l'écriture (autre onglet) : rien n'a bougé.
  if (!updated || updated.length === 0) return { success: false, error: m.notAllowed }

  revalidatePath('/dashboard')
  revalidatePath('/dashboard/listings')
  revalidatePath(`/listing/${listingId}`)
  revalidatePath('/shop')
  revalidatePath('/')
  return { success: true }
}

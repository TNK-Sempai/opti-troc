'use server'

import { after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { rateLimit } from '@/lib/rate-limit'
import { notifyAdminConversationReport } from '@/lib/notifications/discord'
import { ITEM_CARD_COLUMNS, toCard } from '@/components/homepage/home-data'
import { cardTitle } from '@/components/shop/ShopCard'
import { REPORT_REASONS, messagerieCopy, wantedTitleFromSubject, type ReportReason } from '@/lib/copy/messagerie'

const r = messagerieCopy.report

/** 3 signalements par heure et par membre. */
const REPORT_LIMIT = 3
const REPORT_WINDOW_MS = 60 * 60 * 1000

export type ReportResult = { success: true } | { success: false; error: string }

/**
 * Signalement d'une conversation (bloc 10). Aucune table en base : une
 * notification Discord, sur le canal des messages de contact. L'autre membre
 * n'en voit rien.
 */
export async function reportConversation(input: {
  conversationId: string
  reason: ReportReason
  comment?: string
}): Promise<ReportResult> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { success: false, error: r.errors.auth }

  const conversationId = typeof input.conversationId === 'string' ? input.conversationId : ''
  if (!REPORT_REASONS.includes(input.reason)) return { success: false, error: r.errors.reason }
  const comment = typeof input.comment === 'string' ? input.comment.trim().slice(0, r.commentMax) : ''

  // Le membre doit participer à la conversation.
  const { data: participants, error: partError } = await supabaseAdmin
    .from('conversation_participants')
    .select('user_id')
    .eq('conversation_id', conversationId)
  if (partError) {
    logError('reportConversation.participants', partError)
    return { success: false, error: r.errors.generic }
  }
  const ids = (participants ?? []).map((p) => p.user_id)
  if (!ids.includes(user.id)) return { success: false, error: r.errors.notParticipant }

  const limit = rateLimit(`conversation-report:${user.id}`, REPORT_LIMIT, REPORT_WINDOW_MS)
  if (!limit.success) {
    return { success: false, error: r.errors.tooMany(Math.max(1, Math.ceil(limit.retryAfterSeconds / 60))) }
  }

  const otherId = ids.find((id) => id !== user.id) ?? null
  const [profiles, conversation] = await Promise.all([
    supabaseAdmin
      .from('user_profiles')
      .select('id, company_name')
      .in('id', otherId ? [user.id, otherId] : [user.id]),
    supabaseAdmin.from('conversations').select('subject, listing_id').eq('id', conversationId).maybeSingle(),
  ])
  if (profiles.error) logError('reportConversation.profiles', profiles.error)
  if (conversation.error) logError('reportConversation.conversation', conversation.error)
  const companyOf = (id: string) => profiles.data?.find((p) => p.id === id)?.company_name ?? null

  const wanted = wantedTitleFromSubject(conversation.data?.subject)
  let about = wanted ? messagerieCopy.list.wantedAbout(wanted) : null
  const listingId = conversation.data?.listing_id
  if (listingId) {
    const { data: listing, error } = await supabaseAdmin
      .from('listings')
      .select(`id, listing_type, unit_listings(brand, model), lot_listings(total_price, lot_items(brand, quantity)), item_listings(${ITEM_CARD_COLUMNS})`)
      .eq('id', listingId)
      .maybeSingle()
    if (error) logError('reportConversation.listing', error)
    if (listing) about = `${cardTitle(toCard(listing))} (${listingId})`
  }

  const payload = {
    conversationId,
    reason: r.reasons[input.reason],
    comment: comment || null,
    reporter: { id: user.id, company: companyOf(user.id) },
    reported: otherId ? { id: otherId, company: companyOf(otherId) } : null,
    about,
  }
  after(() => notifyAdminConversationReport(payload))

  return { success: true }
}

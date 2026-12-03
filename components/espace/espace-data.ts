/**
 * Données de l'espace membre (bloc 7). Serveur uniquement (clé de service) :
 * chaque requête est filtrée par l'identifiant de la session, jamais par une
 * valeur venue du navigateur.
 *
 * Aucun chiffre inventé : tout vient de la base, et un bloc sans donnée est
 * masqué par la page.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { ITEM_CARD_COLUMNS, toCard, type HomeListingCard } from '@/components/homepage/home-data'
import { cardTitle } from '@/components/shop/ShopCard'
import { loadMyWanted } from '@/components/wanted-items/wanted-data'
import { wantedTitle, type WantedLike } from '@/lib/copy/produits'
import { ONLINE_STATUS, SOLD_STATUS } from '@/lib/copy/listing-statuses'
import { daysSince } from '@/lib/copy/espace'

/** Annonce en ligne depuis plus longtemps : ligne « À traiter ». */
export const STALE_LISTING_DAYS = 60
const OVERVIEW_LISTINGS = 4
const OVERVIEW_MESSAGES = 3
const OVERVIEW_WANTED = 3
const OVERVIEW_STALE = 3

/** Colonnes d'une ligne de Mes annonces (carte + statut, dates et compteurs). */
const MY_LISTING_COLUMNS = `
  id, listing_type, sold_at, status, created_at, views_count, contacts_count,
  unit_listings(brand, model, reference, price, state, size_lens, size_bridge, size_temple),
  lot_listings(total_price, description, lot_items(brand, quantity)),
  item_listings(${ITEM_CARD_COLUMNS}),
  listing_photos(photo_url, is_primary, display_order)
`

export interface MyListing {
  card: HomeListingCard
  title: string
  status: string
  createdAt: string | null
  views: number
  contacts: number
  /** Texte de recherche (marque, modèle, référence, description du lot). */
  searchText: string
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

// Jointures imbriquées non typées finement par le client Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toMyListing(row: any): MyListing {
  const card = toCard(row)
  const unit = one<{ brand?: string; model?: string; reference?: string | null }>(row.unit_listings)
  const lot = one<{ description?: string | null }>(row.lot_listings)
  const item = one<{ title?: string; brand?: string | null; model?: string | null }>(row.item_listings)
  const searchText =
    row.listing_type === 'unit'
      ? [unit?.brand, unit?.model, unit?.reference].filter(Boolean).join(' ')
      : row.listing_type === 'item'
        ? [item?.title, item?.brand, item?.model].filter(Boolean).join(' ')
        : lot?.description ?? ''
  return {
    card,
    title: cardTitle(card),
    status: row.status,
    createdAt: row.created_at,
    views: row.views_count ?? 0,
    contacts: row.contacts_count ?? 0,
    searchText: searchText.toLowerCase(),
  }
}

/** Toutes les annonces du membre, les plus récentes d'abord. */
export async function loadMyListings(userId: string, type: 'unit' | 'lot' | 'item' | null = null): Promise<MyListing[] | null> {
  let query = supabaseAdmin.from('listings').select(MY_LISTING_COLUMNS).eq('user_id', userId)
  if (type) query = query.eq('listing_type', type)
  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) {
    logError('espace.listings', error)
    return null
  }
  return (data ?? []).map(toMyListing)
}

/** Pastilles des onglets : annonces du membre et recherches actives. */
export async function loadTabCounts(userId: string): Promise<{ listings: number; wanted: number }> {
  const [listings, wanted] = await Promise.all([
    supabaseAdmin.from('listings').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabaseAdmin
      .from('wanted_items')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'active'),
  ])
  if (listings.error) logError('espace.count.listings', listings.error)
  if (wanted.error) logError('espace.count.wanted', wanted.error)
  return { listings: listings.count ?? 0, wanted: wanted.count ?? 0 }
}

export interface RecentConversation {
  id: string
  who: string | null
  about: string | null
  text: string | null
  at: string | null
  unread: number
}

export interface MessagesSummary {
  unreadTotal: number
  /** Conversation non lue la plus récente (ligne « À traiter »). */
  latestUnread: RecentConversation | null
  recent: RecentConversation[]
}

const EMPTY_MESSAGES: MessagesSummary = { unreadTotal: 0, latestUnread: null, recent: [] }

/**
 * Messagerie : même règle de non-lu que /api/conversations/unread-count
 * (messages reçus après last_read_at, conversations non archivées).
 */
async function loadMessages(userId: string): Promise<MessagesSummary> {
  const { data: parts, error } = await supabaseAdmin
    .from('conversation_participants')
    .select('conversation_id, last_read_at, is_archived')
    .eq('user_id', userId)
  if (error) {
    logError('espace.messages.participants', error)
    return EMPTY_MESSAGES
  }
  const active = (parts ?? []).filter((p) => p.is_archived !== true)
  if (active.length === 0) return EMPTY_MESSAGES
  const ids = active.map((p) => p.conversation_id as string)
  const lastRead = new Map(active.map((p) => [p.conversation_id as string, p.last_read_at as string | null]))

  const [convs, received, others] = await Promise.all([
    supabaseAdmin
      .from('conversations')
      .select('id, listing_id, last_message_at, created_at')
      .in('id', ids),
    supabaseAdmin
      .from('messages')
      .select('conversation_id, created_at')
      .in('conversation_id', ids)
      .neq('sender_id', userId)
      .order('created_at', { ascending: false })
      .limit(2000),
    supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id, user_id')
      .in('conversation_id', ids)
      .neq('user_id', userId),
  ])
  if (convs.error) logError('espace.messages.conversations', convs.error)
  if (received.error) logError('espace.messages.unread', received.error)
  if (others.error) logError('espace.messages.others', others.error)

  const unreadBy = new Map<string, number>()
  for (const m of received.data ?? []) {
    const id = m.conversation_id as string
    const read = lastRead.get(id)
    if (!read || (m.created_at && Date.parse(m.created_at) > Date.parse(read))) unreadBy.set(id, (unreadBy.get(id) ?? 0) + 1)
  }

  const sorted = [...(convs.data ?? [])].sort((a, b) =>
    (b.last_message_at ?? b.created_at ?? '').localeCompare(a.last_message_at ?? a.created_at ?? '')
  )
  const latestUnreadConv = sorted.find((c) => (unreadBy.get(c.id) ?? 0) > 0) ?? null
  const shown = sorted.slice(0, OVERVIEW_MESSAGES)
  if (latestUnreadConv && !shown.some((c) => c.id === latestUnreadConv.id)) shown.push(latestUnreadConv)

  // Nom de l'entreprise de l'interlocuteur (déjà affiché dans la messagerie).
  const otherBy = new Map<string, string>()
  for (const o of others.data ?? []) {
    if (!otherBy.has(o.conversation_id as string)) otherBy.set(o.conversation_id as string, o.user_id as string)
  }
  const shownIds = shown.map((c) => c.id)
  const otherIds = [...new Set(shownIds.map((id) => otherBy.get(id)).filter((v): v is string => !!v))]
  const listingIds = [...new Set(shown.map((c) => c.listing_id).filter((v): v is string => !!v))]

  const [profiles, listings, lastMessages] = await Promise.all([
    otherIds.length
      ? supabaseAdmin.from('user_profiles').select('id, company_name').in('id', otherIds)
      : Promise.resolve({ data: [], error: null }),
    listingIds.length
      ? supabaseAdmin
          .from('listings')
          .select(`id, listing_type, sold_at, unit_listings(brand, model), lot_listings(total_price, lot_items(brand, quantity)), item_listings(${ITEM_CARD_COLUMNS})`)
          .in('id', listingIds)
      : Promise.resolve({ data: [], error: null }),
    Promise.all(
      shownIds.map((id) =>
        supabaseAdmin
          .from('messages')
          .select('content, created_at')
          .eq('conversation_id', id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      )
    ),
  ])
  if (profiles.error) logError('espace.messages.profiles', profiles.error)
  if (listings.error) logError('espace.messages.listings', listings.error)

  const companyBy = new Map((profiles.data ?? []).map((p) => [p.id as string, p.company_name as string | null]))
  const titleBy = new Map((listings.data ?? []).map((l) => [l.id as string, cardTitle(toCard(l))]))

  const toRecent = (c: (typeof shown)[number]): RecentConversation => {
    const i = shownIds.indexOf(c.id)
    const last = lastMessages[i]?.data
    const other = otherBy.get(c.id)
    return {
      id: c.id,
      who: (other && companyBy.get(other)) || null,
      about: c.listing_id ? titleBy.get(c.listing_id) ?? null : null,
      text: last?.content ?? null,
      at: last?.created_at ?? c.last_message_at ?? null,
      unread: unreadBy.get(c.id) ?? 0,
    }
  }

  let unreadTotal = 0
  for (const n of unreadBy.values()) unreadTotal += n

  return {
    unreadTotal,
    latestUnread: latestUnreadConv ? toRecent(latestUnreadConv) : null,
    recent: shown.slice(0, OVERVIEW_MESSAGES).map(toRecent),
  }
}

export interface OverviewWanted {
  id: string
  name: string
  matches: number
}

export interface OverviewData {
  onlineCount: number
  recentOnline: MyListing[]
  soldCount: number
  /** Ventes les plus récentes d'abord. */
  recentSold: MyListing[]
  stale: { listing: MyListing; days: number }[]
  messages: MessagesSummary
  wanted: OverviewWanted[]
  /** Recherche active avec le plus de correspondances non lues. */
  wantedUnread: { id: string; name: string; count: number } | null
}

async function loadUnreadMatches(userId: string): Promise<Map<string, number>> {
  const { data, error } = await supabaseAdmin
    .from('wanted_item_notifications')
    .select('wanted_item_id, listing_id, listings!inner(status)')
    .eq('user_id', userId)
    .eq('is_read', false)
    .eq('listings.status', ONLINE_STATUS)
  const counts = new Map<string, number>()
  if (error) {
    logError('espace.wanted.unread', error)
    return counts
  }
  for (const n of data ?? []) {
    const id = n.wanted_item_id as string
    counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
}

export async function loadOverview(userId: string): Promise<OverviewData> {
  const [listings, messages, wantedItems, unreadMatches] = await Promise.all([
    loadMyListings(userId),
    loadMessages(userId),
    loadMyWanted(userId),
    loadUnreadMatches(userId),
  ])

  const online = (listings ?? []).filter((l) => l.status === ONLINE_STATUS)
  const sold = (listings ?? [])
    .filter((l) => l.status === SOLD_STATUS)
    .sort((a, b) => (b.card.soldAt ?? '').localeCompare(a.card.soldAt ?? ''))
  const now = new Date()
  const stale = online
    .filter((l) => l.createdAt && daysSince(l.createdAt, now) > STALE_LISTING_DAYS)
    .map((listing) => ({ listing, days: daysSince(listing.createdAt as string, now) }))
    .sort((a, b) => b.days - a.days)
    .slice(0, OVERVIEW_STALE)

  const activeWanted = wantedItems.filter((w) => w.status === 'active')
  const nameOf = (w: WantedLike) => wantedTitle(w)

  let wantedUnread: OverviewData['wantedUnread'] = null
  for (const w of activeWanted) {
    const count = unreadMatches.get(w.id) ?? 0
    if (count > 0 && (!wantedUnread || count > wantedUnread.count)) {
      wantedUnread = { id: w.id, name: nameOf(w), count }
    }
  }

  return {
    onlineCount: online.length,
    recentOnline: online.slice(0, OVERVIEW_LISTINGS),
    soldCount: sold.length,
    recentSold: sold.slice(0, OVERVIEW_LISTINGS),
    stale,
    messages,
    wanted: activeWanted.slice(0, OVERVIEW_WANTED).map((w) => ({ id: w.id, name: nameOf(w), matches: w.matches.length })),
    wantedUnread,
  }
}

/**
 * Données des recherches de confrères. Serveur uniquement (clé de service,
 * colonnes choisies). Le nom du demandeur n'est jamais lu : seulement sa
 * ville et son pays.
 *
 * Les colonnes size_lens, size_bridge et size_temple viennent de la migration
 * supabase/migrations/20261201120000_wanted_items_calibre_matching.sql, à
 * appliquer avant de déployer ce code.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { listingCardColumns, toCard, type HomeListingCard } from '@/components/homepage/home-data'

export const WANTED_PAGE_SIZE = 12
const MAX_PAGES = 20

export interface PublicWantedItem {
  id: string
  /** Bloc 13 : monture, ou catégorie de produit avec type et titre. */
  category: string
  itemType: string | null
  title: string | null
  brand: string | null
  model: string | null
  reference: string | null
  description: string | null
  maxPrice: number | null
  sizeLens: number | null
  sizeBridge: number | null
  sizeTemple: number | null
  createdAt: string | null
  city: string | null
  country: string | null
  /** Recherche du visiteur connecté (calculé ici, l'identifiant ne sort pas). */
  isOwn: boolean
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

export function parseWantedPage(value: string | undefined): number {
  return Math.min(Math.max(parseInt(value || '1', 10) || 1, 1), MAX_PAGES)
}

export async function countActiveWanted(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('wanted_items')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'active')
  if (error) {
    logError('wanted.count', error)
    return 0
  }
  return count ?? 0
}

/** Recherches actives, les plus récentes d'abord, paginées en base. */
export async function loadPublicWanted(
  page: number,
  viewerId: string | null
): Promise<{ items: PublicWantedItem[]; hasMore: boolean }> {
  const end = page * WANTED_PAGE_SIZE - 1
  const { data, error, count } = await supabaseAdmin
    .from('wanted_items')
    .select(
      'id, user_id, category, item_type, title, brand, model, reference, description, max_price, size_lens, size_bridge, size_temple, created_at, user_profiles(city, country)',
      { count: 'exact' }
    )
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(0, end)
  if (error) {
    logError('wanted.list', error)
    return { items: [], hasMore: false }
  }
  const items = (data ?? []).map((row) => {
    const profile = one<{ city: string | null; country: string | null }>(row.user_profiles)
    return {
      id: row.id,
      category: row.category ?? 'monture',
      itemType: row.item_type ?? null,
      title: row.title ?? null,
      brand: row.brand,
      model: row.model,
      reference: row.reference,
      description: row.description,
      maxPrice: row.max_price,
      sizeLens: row.size_lens,
      sizeBridge: row.size_bridge,
      sizeTemple: row.size_temple,
      createdAt: row.created_at,
      city: profile?.city ?? null,
      country: profile?.country ?? null,
      isOwn: viewerId !== null && row.user_id === viewerId,
    }
  })
  return { items, hasMore: (count ?? 0) > end + 1 && page < MAX_PAGES }
}

export interface MyWantedItem {
  id: string
  category: string
  item_type: string | null
  title: string | null
  brand: string | null
  model: string | null
  reference: string | null
  description: string | null
  max_price: number | null
  size_lens: number | null
  size_bridge: number | null
  size_temple: number | null
  status: string | null
  created_at: string | null
  matches: HomeListingCard[]
  /** Annonces correspondantes pas encore lues au chargement (marque Nouveau). */
  newListingIds: string[]
}

/**
 * Recherches du membre et leurs correspondances : annonces actives liées par
 * les notifications existantes (wanted_item_notifications).
 */
export async function loadMyWanted(userId: string): Promise<MyWantedItem[]> {
  const { data: items, error } = await supabaseAdmin
    .from('wanted_items')
    .select('id, category, item_type, title, brand, model, reference, description, max_price, size_lens, size_bridge, size_temple, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) {
    logError('wanted.mine', error)
    return []
  }
  if (!items || items.length === 0) return []

  const { data: notifications, error: notifError } = await supabaseAdmin
    .from('wanted_item_notifications')
    .select('wanted_item_id, listing_id, is_read')
    .eq('user_id', userId)
    .in('wanted_item_id', items.map((i) => i.id))
  if (notifError) logError('wanted.notifications', notifError)

  const listingIds = [...new Set((notifications ?? []).map((n) => n.listing_id as string))]
  const cards = new Map<string, HomeListingCard>()
  if (listingIds.length > 0) {
    const { data: listings, error: listingsError } = await supabaseAdmin
      .from('listings')
      .select(listingCardColumns())
      .in('id', listingIds)
      .eq('status', 'active')
    if (listingsError) logError('wanted.matches', listingsError)
    for (const row of listings ?? []) {
      const card = toCard(row)
      cards.set(card.id, card)
    }
  }

  return items.map((item) => ({
    ...item,
    matches: (notifications ?? [])
      .filter((n) => n.wanted_item_id === item.id)
      .map((n) => cards.get(n.listing_id as string))
      .filter((c): c is HomeListingCard => Boolean(c)),
    newListingIds: (notifications ?? [])
      .filter((n) => n.wanted_item_id === item.id && n.is_read === false)
      .map((n) => n.listing_id as string),
  }))
}

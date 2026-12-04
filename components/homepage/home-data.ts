/**
 * Données de la page d'accueil. Serveur uniquement (clé de service, comme
 * /want-to-buy) : ne pas importer depuis un composant client.
 *
 * Rien n'est chargé en entier : les totaux sont des comptages en base, et les
 * listes ne sont lues qu'au-delà de leur seuil, avec une limite.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { getLaunchOfferCounts } from '@/lib/launch-offer'
import { logError } from '@/lib/logger'
import { formatCalibre } from '@/lib/copy/listing'
import { PUBLIC_LIST_STATUSES } from '@/lib/copy/listing-statuses'
import { itemSpecLine, type ItemSpecInput } from '@/lib/product-categories'
import { getLabels } from '@/lib/i18n/labels'

/** En dessous, l'accueil reste en état de lancement (pas de rangée d'annonces). */
export const HOME_LISTINGS_THRESHOLD = 6
/** En dessous, la tuile Recherches montre l'aperçu au lieu de la liste. */
export const HOME_WANTED_THRESHOLD = 3

const LATEST_LIMIT = 10
const WANTED_LIMIT = 3
const SOLD_LIMIT = 4
/** Fenêtre de la rangée Vendues récemment (accueil et /shop). */
export const SOLD_WINDOW_MS = 48 * 60 * 60 * 1000

export interface HomeListingCard {
  id: string
  /** unit : monture ; lot : lot de montures ; item : produit (bloc 13). */
  type: 'unit' | 'lot' | 'item'
  brand: string | null
  model: string | null
  state: string | null
  reference: string | null
  price: number | null
  /** Calibre "50 □ 19 · 145", seulement s'il est renseigné. */
  calibre: string | null
  lotPieces: number
  lotRefs: number
  photoUrl: string | null
  city: string | null
  country: string | null
  /** Date de vente (annonces vendues), sinon null. */
  soldAt: string | null
  /** Statut de l'annonce (badge Réservée). */
  status: string | null
  /** Produit : catégorie (accessoire, entretien, piece, materiel), sinon null. */
  itemCategory: string | null
  /** Produit : titre saisi par le vendeur. */
  itemTitle: string | null
  /** Produit : ligne d'information (marque, quantité, péremption). */
  itemSpec: string | null
}

export interface HomeWantedItem {
  id: string
  category: string
  item_type: string | null
  title: string | null
  brand: string | null
  model: string | null
  reference: string | null
  maxPrice: number | null
  city: string | null
  country: string | null
}

export interface HomeData {
  activeListings: number
  activeWanted: number
  placesLeft: number
  freeLeft: number
  latest: HomeListingCard[]
  sold: HomeListingCard[]
  wanted: HomeWantedItem[]
}

/** Colonnes d'un produit utiles aux cartes (bloc 13). */
export const ITEM_CARD_COLUMNS =
  'category, item_type, title, brand, model, year, condition, capacity, quantity, expiry_date, price'

/**
 * Colonnes d'une carte d'annonce (accueil, /shop, fiche). Jamais de nom,
 * d'e-mail ni d'identifiant de vendeur : seulement sa ville et son pays.
 * `inner` transforme une jointure en filtre (seules les annonces qui ont
 * une ligne liée correspondante sont gardées).
 */
export function listingCardColumns(inner: { unit?: boolean; lot?: boolean; item?: boolean } = {}) {
  return `
  id, listing_type, status, sold_at,
  unit_listings${inner.unit ? '!inner' : ''}(brand, model, reference, price, state, size_lens, size_bridge, size_temple),
  lot_listings${inner.lot ? '!inner' : ''}(total_price, lot_items(brand, quantity)),
  item_listings${inner.item ? '!inner' : ''}(${ITEM_CARD_COLUMNS}),
  listing_photos(photo_url, is_primary, display_order),
  user_profiles!listings_user_id_fkey(city, country)
`
}

const LISTING_COLUMNS = listingCardColumns()

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

/**
 * specLine : ligne d'information d'un produit, dans la langue de la page
 * (getLabels().itemSpecLine) ; française par défaut pour les appelants hors
 * des pages traduites (API, espace membre, en attente d'extraction).
 */
// Les jointures imbriquées ne sont pas typées finement par le client Supabase.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toCard(row: any, specLine: (item: ItemSpecInput) => string | null = itemSpecLine): HomeListingCard {
  const unit = one(row.unit_listings)
  const lot = one(row.lot_listings)
  const seller = one(row.user_profiles)
  const photos: { photo_url: string; is_primary: boolean | null; display_order: number | null }[] =
    row.listing_photos ?? []
  const photo =
    photos.find((p) => p.is_primary) ??
    [...photos].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]
  const items: { brand: string; quantity: number }[] = lot?.lot_items ?? []
  const brands = new Set(items.map((i) => i.brand))
  const isUnit = row.listing_type === 'unit'

  if (row.listing_type === 'item') {
    const item = one(row.item_listings)
    return {
      id: row.id,
      type: 'item',
      brand: item?.brand ?? null,
      model: item?.model ?? null,
      state: item?.condition ?? null,
      reference: null,
      price: item?.price ?? null,
      calibre: null,
      lotPieces: 0,
      lotRefs: 0,
      photoUrl: photo?.photo_url ?? null,
      city: seller?.city ?? null,
      country: seller?.country ?? null,
      soldAt: row.sold_at ?? null,
      status: row.status ?? null,
      itemCategory: item?.category ?? null,
      itemTitle: item?.title ?? null,
      itemSpec: item ? specLine(item) : null,
    }
  }

  return {
    id: row.id,
    type: isUnit ? 'unit' : 'lot',
    brand: isUnit ? unit?.brand ?? null : brands.size === 1 ? [...brands][0] : null,
    model: isUnit ? unit?.model ?? null : null,
    state: isUnit ? unit?.state ?? null : null,
    reference: isUnit ? unit?.reference ?? null : null,
    price: isUnit ? unit?.price ?? null : lot?.total_price ?? null,
    calibre: isUnit ? formatCalibre(unit?.size_lens, unit?.size_bridge, unit?.size_temple) : null,
    lotPieces: items.reduce((sum, i) => sum + (i.quantity ?? 0), 0),
    lotRefs: items.length,
    photoUrl: photo?.photo_url ?? null,
    city: seller?.city ?? null,
    country: seller?.country ?? null,
    soldAt: row.sold_at ?? null,
    status: row.status ?? null,
    itemCategory: null,
    itemTitle: null,
    itemSpec: null,
  }
}

async function countRows(table: 'listings' | 'wanted_items'): Promise<number> {
  // Annonces : en ligne et réservées (seuils de l'accueil). Recherches : actives.
  const statuses: string[] = table === 'listings' ? [...PUBLIC_LIST_STATUSES] : ['active']
  const { count, error } = await supabaseAdmin
    .from(table)
    .select('id', { count: 'exact', head: true })
    .in('status', statuses)
  if (error) {
    logError(`home.count.${table}`, error)
    return 0
  }
  return count ?? 0
}

async function loadLatest(): Promise<HomeListingCard[]> {
  const labels = await getLabels()
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(LISTING_COLUMNS)
    .in('status', [...PUBLIC_LIST_STATUSES])
    .order('created_at', { ascending: false })
    .limit(LATEST_LIMIT)
  if (error) {
    logError('home.latest', error)
    return []
  }
  return (data ?? []).map((row) => toCard(row, labels.itemSpecLine))
}

/** Annonces vendues depuis moins de 48 h, 4 au plus (accueil et /shop). */
export async function loadSold(): Promise<HomeListingCard[]> {
  const labels = await getLabels()
  const since = new Date(Date.now() - SOLD_WINDOW_MS).toISOString()
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(LISTING_COLUMNS)
    .eq('status', 'sold')
    .gte('sold_at', since)
    .order('sold_at', { ascending: false })
    .limit(SOLD_LIMIT)
  if (error) {
    logError('home.sold', error)
    return []
  }
  return (data ?? []).map((row) => toCard(row, labels.itemSpecLine))
}

async function loadWanted(): Promise<HomeWantedItem[]> {
  // Ville ou pays du demandeur seulement : jamais son nom ni son entreprise.
  const { data, error } = await supabaseAdmin
    .from('wanted_items')
    .select('id, category, item_type, title, brand, model, reference, max_price, user_profiles(city, country)')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(WANTED_LIMIT)
  if (error) {
    logError('home.wanted', error)
    return []
  }
  return (data ?? []).map((row) => {
    const profile = one(row.user_profiles)
    return {
      id: row.id,
      category: row.category ?? 'monture',
      item_type: row.item_type ?? null,
      title: row.title ?? null,
      brand: row.brand,
      model: row.model,
      reference: row.reference,
      maxPrice: row.max_price,
      city: profile?.city ?? null,
      country: profile?.country ?? null,
    }
  })
}

export async function loadHomeData(): Promise<HomeData> {
  const [activeListings, activeWanted, offer] = await Promise.all([
    countRows('listings'),
    countRows('wanted_items'),
    getLaunchOfferCounts(),
  ])

  const hasListings = activeListings >= HOME_LISTINGS_THRESHOLD
  const hasWanted = activeWanted >= HOME_WANTED_THRESHOLD

  const [latest, sold, wanted] = await Promise.all([
    hasListings ? loadLatest() : Promise.resolve([]),
    hasListings ? loadSold() : Promise.resolve([]),
    hasWanted ? loadWanted() : Promise.resolve([]),
  ])

  return {
    activeListings,
    activeWanted,
    placesLeft: offer.placesLeft,
    freeLeft: offer.freeLeft,
    latest,
    sold,
    wanted,
  }
}

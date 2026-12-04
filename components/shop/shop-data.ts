/**
 * Données de /shop. Serveur uniquement (clé de service, colonnes choisies).
 *
 * Filtres, tri et pagination sont faits en base : une requête par page,
 * limitée par range(). Les paramètres d'URL existants sont conservés :
 * search, type, brand, model, gender, category, state, minPrice, maxPrice,
 * sort, view, page.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { PUBLIC_LIST_STATUSES } from '@/lib/copy/listing-statuses'
import { validateListingType, type ListingType } from '@/lib/validations/query-params'
import {
  HOME_LISTINGS_THRESHOLD,
  listingCardColumns,
  loadSold,
  toCard,
  type HomeListingCard,
} from '@/components/homepage/home-data'
import {
  containsPattern,
  extractLensCalibre,
  itemSearchFilter,
  lensCalibreValues,
  splitSearchWords,
  unitSearchFilter,
} from './search-filter'
import { ITEM_CATEGORIES, ITEM_CATEGORY_KEYS, isItemCategory, type ItemCategoryKey } from '@/lib/product-categories'
import { getLabels } from '@/lib/i18n/labels'

export const SHOP_PAGE_SIZE = 12
/** Au-delà, le bouton "Afficher plus" s'arrête (240 annonces affichées). */
const MAX_PAGES = 20
const BRAND_SCAN_LIMIT = 2000

const GENDERS = ['homme', 'femme', 'mixte', 'enfant'] as const
const CATEGORIES = ['vue', 'solaires', 'sport'] as const
const STATES = ['neuf_etiquette', 'neuf_sans_etiquette', 'tres_bon', 'bon'] as const
const SORTS = ['recent', 'views', 'price_asc', 'price_desc'] as const

export type ShopSort = (typeof SORTS)[number]

export interface ShopSearchParams {
  search?: string
  type?: string
  brand?: string
  model?: string
  gender?: string
  category?: string
  /** Catégorie de produit (bloc 13) : accessoire, entretien, piece, materiel. */
  categorie?: string
  state?: string
  sort?: string
  minPrice?: string
  maxPrice?: string
  view?: string
  page?: string
  /** Ancien paramètre : ignoré, la taille de page est fixe. */
  pageSize?: string
}

export interface ShopFilters {
  search: string | null
  type: ListingType | null
  brand: string | null
  model: string | null
  gender: string | null
  category: string | null
  /** Produit (bloc 13) : catégorie choisie par la pastille, avec type = 'item'. */
  itemCategory: ItemCategoryKey | null
  state: string | null
  minPrice: number | null
  maxPrice: number | null
  sort: ShopSort
  view: 'grid' | 'list'
  page: number
}

function pick<T extends string>(value: string | undefined, allowed: readonly T[]): T | null {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : null
}

function price(value: string | undefined): number | null {
  if (!value) return null
  const n = Number(value.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Saisie libre gardée telle quelle : l'échappement se fait dans search-filter.ts. */
function cleanText(value: string | undefined, max = 120): string | null {
  const trimmed = value?.trim().slice(0, max)
  return trimmed || null
}

export function parseShopParams(params: ShopSearchParams): ShopFilters {
  const page = Math.min(Math.max(parseInt(params.page || '1', 10) || 1, 1), MAX_PAGES)
  const itemCategory = isItemCategory(params.categorie) ? params.categorie : null
  return {
    search: cleanText(params.search),
    // Une catégorie de produit implique le type « item ».
    type: itemCategory ? 'item' : validateListingType(params.type) ?? null,
    itemCategory,
    brand: params.brand && params.brand !== 'all' ? params.brand.slice(0, 80) : null,
    model: params.model && params.model !== 'all' ? params.model.slice(0, 120) : null,
    gender: pick(params.gender, GENDERS),
    category: pick(params.category, CATEGORIES),
    state: pick(params.state, STATES),
    minPrice: price(params.minPrice),
    maxPrice: price(params.maxPrice),
    sort: pick(params.sort, SORTS) ?? 'recent',
    view: params.view === 'list' ? 'list' : 'grid',
    page,
  }
}

/** Nombre de filtres actifs (pour le bouton "Filtres · N"), recherche exclue. */
export function countActiveFilters(f: ShopFilters): number {
  return [f.type, f.brand, f.model, f.gender, f.category, f.state, f.minPrice ?? f.maxPrice].filter(
    (v) => v !== null && v !== undefined
  ).length
}

/** Annonces visibles dans les listes : en ligne et réservées (seuils de lancement). */
export async function countActiveListings(): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .in('status', [...PUBLIC_LIST_STATUSES])
  if (error) {
    logError('shop.countActive', error)
    return 0
  }
  return count ?? 0
}

/** Annonces actives filtrées, triées et paginées en base. */
export async function loadShopListings(
  f: ShopFilters
): Promise<{ cards: HomeListingCard[]; hasMore: boolean }> {
  const labels = await getLabels()
  // Les filtres propres aux montures à l'unité excluent les lots, comme avant.
  // Calibre verre saisi dans la recherche ("lindberg 52") : seules les
  // montures à l'unité ont un calibre, donc les lots sont exclus.
  const { lens, words } = extractLensCalibre(splitSearchWords(f.search))
  const unitOnly =
    f.type === 'unit' || lens !== null || !!(f.brand || f.model || f.gender || f.category || f.state)
  const lotOnly = f.type === 'lot' && !unitOnly
  const itemOnly = f.type === 'item' && !unitOnly
  // « Tout » : montures, lots et produits.
  const both = !unitOnly && !lotOnly && !itemOnly
  const withUnits = unitOnly || both
  const withLots = lotOnly || both
  const withItems = itemOnly || both

  let query = supabaseAdmin
    .from('listings')
    .select(listingCardColumns({ unit: unitOnly, lot: lotOnly, item: itemOnly }), { count: 'exact' })
    .in('status', [...PUBLIC_LIST_STATUSES])

  if (f.type) query = query.eq('listing_type', f.type)
  if (itemOnly && f.itemCategory) query = query.eq('item_listings.category', f.itemCategory)
  if (f.brand) query = query.eq('unit_listings.brand', f.brand)
  if (f.model) query = query.eq('unit_listings.model', f.model)
  if (f.gender) query = query.eq('unit_listings.gender', f.gender)
  if (f.category) query = query.eq('unit_listings.category', f.category)
  if (f.state) query = query.eq('unit_listings.state', f.state)

  if (f.minPrice !== null) {
    if (withUnits) query = query.gte('unit_listings.price', f.minPrice)
    if (withLots) query = query.gte('lot_listings.total_price', f.minPrice)
    if (withItems) query = query.gte('item_listings.price', f.minPrice)
  }
  if (f.maxPrice !== null) {
    if (withUnits) query = query.lte('unit_listings.price', f.maxPrice)
    if (withLots) query = query.lte('lot_listings.total_price', f.maxPrice)
    if (withItems) query = query.lte('item_listings.price', f.maxPrice)
  }

  // Calibre verre à 1 mm près (size_lens est du texte : liste des valeurs exactes).
  if (lens !== null) query = query.in('unit_listings.size_lens', lensCalibreValues(lens))

  // Chaque mot doit être trouvé (marque, modèle ou référence ; description d'un lot).

  // Produit : titre, marque, modèle ou type.
  const unitFilter = unitSearchFilter(words)
  if (unitFilter) {
    if (withUnits) query = query.or(unitFilter, { referencedTable: 'unit_listings' })
    if (withLots) {
      for (const word of words) query = query.ilike('lot_listings.description', containsPattern(word))
    }
    const itemFilter = itemSearchFilter(words, (word) => itemTypeValues(word, f.itemCategory))
    if (withItems && itemFilter) query = query.or(itemFilter, { referencedTable: 'item_listings' })
  }

  // Type "Tout" avec un filtre sur les lignes liées : on garde une annonce
  // si sa monture, son lot OU son produit correspond.
  if (both && (unitFilter || f.minPrice !== null || f.maxPrice !== null)) {
    query = query.or('unit_listings.not.is.null,lot_listings.not.is.null,item_listings.not.is.null')
  }

  if (f.sort === 'views') {
    query = query.order('views_count', { ascending: false, nullsFirst: false })
  } else if (f.sort === 'price_asc' || f.sort === 'price_desc') {
    const ascending = f.sort === 'price_asc'
    // Prix sur trois tables : avec "Tout", montures, puis lots, puis produits.
    if (withUnits) query = query.order('unit_listings(price)', { ascending, nullsFirst: false })
    if (withLots) query = query.order('lot_listings(total_price)', { ascending, nullsFirst: false })
    if (withItems) query = query.order('item_listings(price)', { ascending, nullsFirst: false })
  }
  query = query.order('created_at', { ascending: false })

  const end = f.page * SHOP_PAGE_SIZE - 1
  const { data, error, count } = await query.range(0, end)
  if (error) {
    logError('shop.listings', error)
    return { cards: [], hasMore: false }
  }
  return {
    cards: (data ?? []).map((row) => toCard(row, labels.itemSpecLine)),
    hasMore: (count ?? 0) > end + 1 && f.page < MAX_PAGES,
  }
}

/** Sans accents ni majuscules. */
function fold(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

/** Types de produit dont le libellé contient le mot (dans la catégorie choisie, sinon toutes). */
function itemTypeValues(word: string, category: ItemCategoryKey | null): string[] {
  const needle = fold(word)
  if (needle.length < 3) return []
  const keys = category ? [category] : ITEM_CATEGORY_KEYS
  const values = new Set<string>()
  for (const key of keys) {
    for (const t of ITEM_CATEGORIES[key].types) {
      if (t.value !== 'autre' && fold(t.label).includes(needle)) values.add(t.value)
    }
  }
  return [...values]
}

/** État de lancement : les quelques annonces actives, sans filtre. */
export async function loadLaunchListings(): Promise<HomeListingCard[]> {
  const labels = await getLabels()
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(listingCardColumns())
    .in('status', [...PUBLIC_LIST_STATUSES])
    .order('created_at', { ascending: false })
    .limit(HOME_LISTINGS_THRESHOLD)
  if (error) {
    logError('shop.launch', error)
    return []
  }
  return (data ?? []).map((row) => toCard(row, labels.itemSpecLine))
}

/** Marques des montures actives, pour le filtre (une seule colonne lue). */
export async function loadBrands(): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('unit_listings')
    .select('brand, listings!inner(status)')
    .in('listings.status', [...PUBLIC_LIST_STATUSES])
    .limit(BRAND_SCAN_LIMIT)
  if (error) {
    logError('shop.brands', error)
    return []
  }
  const brands = new Set<string>()
  for (const row of data ?? []) if (row.brand) brands.add(row.brand.trim())
  return [...brands].sort((a, b) => a.localeCompare(b, 'fr'))
}

export { loadSold, HOME_LISTINGS_THRESHOLD as SHOP_LISTINGS_THRESHOLD }
export type { HomeListingCard as ShopCard }

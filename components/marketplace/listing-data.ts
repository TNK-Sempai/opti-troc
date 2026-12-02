/**
 * Données de la fiche annonce. Serveur uniquement (clé de service, colonnes
 * choisies). Seules les annonces en ligne, réservées ou vendues sont publiques :
 * les annonces en pause, suspendues, bannies ou archivées restent introuvables.
 */
import { cache } from 'react'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { PUBLIC_LIST_STATUSES, PUBLIC_PAGE_STATUSES } from '@/lib/copy/listing-statuses'
import { listingCardColumns, toCard, type HomeListingCard } from '@/components/homepage/home-data'


const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SIMILAR_LIMIT = 4

export interface ListingUnit {
  brand: string
  model: string
  reference: string | null
  price: number
  state: string
  category: string
  gender: string
  material: string | null
  color_frame: string | null
  description: string
  size_lens: string | null
  size_bridge: string | null
  size_temple: string | null
  allow_hand_delivery: boolean | null
}

export interface ListingLot {
  total_price: number
  description: string
  allow_partial_sale: boolean | null
}

export interface ListingPhoto {
  id: string
  photo_url: string
  is_primary: boolean | null
  display_order: number | null
}

export interface ListingRow {
  id: string
  user_id: string
  listing_type: string
  status: string
  created_at: string | null
  sold_at: string | null
  unit: ListingUnit | null
  lot: ListingLot | null
  photos: ListingPhoto[]
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

/** Annonce publique (active ou vendue), ou null. Mémorisée pour la requête en cours. */
export const getPublicListing = cache(async (id: string): Promise<ListingRow | null> => {
  if (!UUID.test(id)) return null
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(
      `id, user_id, listing_type, status, created_at, sold_at,
      unit_listings(brand, model, reference, price, state, category, gender, material, color_frame, description, size_lens, size_bridge, size_temple, allow_hand_delivery),
      lot_listings(total_price, description, allow_partial_sale),
      listing_photos(id, photo_url, is_primary, display_order)`
    )
    .eq('id', id)
    .in('status', [...PUBLIC_PAGE_STATUSES])
    .maybeSingle()
  if (error) {
    logError('listing.get', error)
    return null
  }
  if (!data) return null
  const photos = [...(data.listing_photos ?? [])].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1
    if (b.is_primary && !a.is_primary) return 1
    return (a.display_order ?? 0) - (b.display_order ?? 0)
  })
  return {
    id: data.id,
    user_id: data.user_id,
    listing_type: data.listing_type,
    status: data.status,
    created_at: data.created_at,
    sold_at: data.sold_at,
    unit: one(data.unit_listings) as ListingUnit | null,
    lot: one(data.lot_listings) as ListingLot | null,
    photos,
  }
})

export interface ListingSeller {
  company_name: string | null
  city: string | null
  country: string | null
  created_at: string | null
  validation_date: string | null
}

export async function getSeller(userId: string): Promise<ListingSeller | null> {
  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .select('company_name, city, country, created_at, validation_date')
    .eq('id', userId)
    .maybeSingle()
  if (error) logError('listing.seller', error)
  return data ?? null
}

export interface LotItem {
  id: string
  brand: string
  model: string
  reference: string | null
  state: string
  quantity: number
}

export async function getLotItems(listingId: string): Promise<LotItem[]> {
  const { data, error } = await supabaseAdmin
    .from('lot_items')
    .select('id, brand, model, reference, state, quantity')
    .eq('lot_id', listingId)
    .order('display_order')
  if (error) logError('listing.lotItems', error)
  return data ?? []
}

/**
 * Montures proches d'une annonce vendue : jusqu'à 4 annonces actives de la
 * même marque, sinon du même type.
 */
export async function getSimilarListings(listing: ListingRow): Promise<HomeListingCard[]> {
  if (listing.unit?.brand) {
    const { data, error } = await supabaseAdmin
      .from('listings')
      .select(listingCardColumns({ unit: true }))
      .in('status', [...PUBLIC_LIST_STATUSES])
      .neq('id', listing.id)
      .eq('unit_listings.brand', listing.unit.brand)
      .order('created_at', { ascending: false })
      .limit(SIMILAR_LIMIT)
    if (error) logError('listing.similarBrand', error)
    if (data && data.length > 0) return data.map(toCard)
  }
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(listingCardColumns())
    .in('status', [...PUBLIC_LIST_STATUSES])
    .neq('id', listing.id)
    .eq('listing_type', listing.listing_type)
    .order('created_at', { ascending: false })
    .limit(SIMILAR_LIMIT)
  if (error) logError('listing.similarType', error)
  return (data ?? []).map(toCard)
}

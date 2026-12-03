import type { Metadata } from 'next'
import Link from 'next/link'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { validateListingType } from '@/lib/validations/query-params'
import { euros } from '@/lib/copy/home'
import { listingsCopy as c } from '@/lib/copy/admin'
import { offerCategoryLabel } from '@/lib/product-categories'
import { AdminAvatar, AdminPager, AdminSearch, FilterChips, listingStatusBadge } from '@/components/admin/AdminParts'
import { ListingRowAction } from '@/components/admin/listing-actions'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: c.metaTitle }

interface SearchParams {
  search?: string
  type?: string
  page?: string
  pageSize?: string
}

export default async function AdminListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams

  const page = Math.max(1, parseInt(params.page || '1') || 1)
  const pageSize = Math.min(parseInt(params.pageSize || '25') || 25, 100)
  const offset = (page - 1) * pageSize

  let query = supabaseAdmin
    .from('listings')
    .select(
      `
      *,
      unit_listings(*),
      lot_listings(*),
      item_listings(*),
      listing_photos(*),
      seller:user_profiles!listings_user_id_fkey(company_name, city)
    `,
      { count: 'exact' }
    )

  const validType = validateListingType(params.type)
  if (validType) {
    query = query.eq('listing_type', validType)
  }

  const { data: allListings, error } = await query.order('created_at', { ascending: false })

  if (error) {
    logError('AdminListingsPage', error)
  }

  const listings = allListings || []

  let enrichedListings = listings.map((listing) => {
    // unit_listings et lot_listings peuvent arriver en tableau.
    const raw =
      listing.listing_type === 'unit'
        ? listing.unit_listings
        : listing.listing_type === 'item'
          ? listing.item_listings
          : listing.lot_listings
    const details =
      listing.listing_type !== 'lot'
        ? Array.isArray(raw)
          ? raw[0]
          : raw
        : Array.isArray(listing.lot_listings)
          ? listing.lot_listings[0]
          : listing.lot_listings
    return { ...listing, details }
  })

  if (params.search) {
    const searchLower = params.search.toLowerCase()
    enrichedListings = enrichedListings.filter((listing) => {
      if (listing.listing_type === 'unit' && listing.details) {
        return (
          listing.details.brand?.toLowerCase().includes(searchLower) ||
          listing.details.model?.toLowerCase().includes(searchLower) ||
          listing.details.reference?.toLowerCase().includes(searchLower) ||
          listing.seller?.company_name?.toLowerCase().includes(searchLower)
        )
      } else if (listing.listing_type === 'item' && listing.details) {
        return (
          listing.details.title?.toLowerCase().includes(searchLower) ||
          listing.details.brand?.toLowerCase().includes(searchLower) ||
          listing.seller?.company_name?.toLowerCase().includes(searchLower)
        )
      } else if (listing.listing_type === 'lot' && listing.details) {
        return (
          listing.details.description?.toLowerCase().includes(searchLower) ||
          listing.seller?.company_name?.toLowerCase().includes(searchLower)
        )
      }
      return false
    })
  }

  const totalResults = enrichedListings.length
  const paginatedListings = enrichedListings.slice(offset, offset + pageSize)

  const currentType = params.type || 'all'
  const counts = {
    all: listings.length,
    unit: listings.filter((l) => l.listing_type === 'unit').length,
    lot: listings.filter((l) => l.listing_type === 'lot').length,
  }

  function buildUrl(overrides: Record<string, string>) {
    const base: Record<string, string> = {}
    if (params.type) base.type = params.type
    if (params.search) base.search = params.search
    base.pageSize = String(pageSize)
    return `/admin/listings?${new URLSearchParams({ ...base, ...overrides }).toString()}`
  }

  return (
    <div className={a.wrap}>
      <div className={a.listHead}>
        <div>
          <h1 className={a.h1}>{c.title}</h1>
          <p className={a.sub}>{c.count(totalResults)}</p>
        </div>
        <AdminSearch defaultValue={params.search} placeholder={c.searchPlaceholder} hidden={{ type: params.type }} />
      </div>

      <FilterChips
        items={(['all', 'unit', 'lot'] as const).map((key) => ({
          href: `/admin/listings?type=${key}`,
          label: c.filters[key],
          count: validType ? undefined : counts[key],
          on: currentType === key,
        }))}
      />

      <div className={`${shop.panel} ${a.rows}`}>
        {paginatedListings.length === 0 ? (
          <div className={a.empty}>
            <b>{c.empty}</b>
            <p>{params.search || currentType !== 'all' ? c.emptyFiltered : c.emptyAll}</p>
          </div>
        ) : (
          <ul className={a.rows}>
            {paginatedListings.map((listing) => {
              const isUnit = listing.listing_type === 'unit'
              const isItem = listing.listing_type === 'item'
              const details = listing.details
              const title = isItem && details
                ? details.title
                : isUnit && details
                  ? `${details.brand} ${details.model}`.trim()
                  : c.lotTitle
              const price = details ? Number(isUnit || isItem ? details.price : details.total_price) : NaN
              const seller = listing.seller?.company_name || c.seller
              const info = [
                seller,
                Number.isFinite(price) ? euros(price) : null,
                isItem ? offerCategoryLabel(details?.category) ?? c.item : isUnit ? c.unit : c.lot,
                c.views(listing.views_count || 0),
              ]
                .filter(Boolean)
                .join(' · ')
              const badge = listingStatusBadge(listing.status)
              return (
                <li key={listing.id}>
                  <div className={a.row}>
                    <AdminAvatar name={seller} seed={listing.user_id ?? listing.id} />
                    <span className={a.rowMain}>
                      <Link href={`/admin/listings/${listing.id}`} className={a.rowTitle}>
                        {title}
                      </Link>
                      <span className={a.rowSub}>{info}</span>
                    </span>
                    <span className={a.rowSide}>
                      <span className={`${shop.badge} ${badge.tone}`}>{badge.label}</span>
                      <ListingRowAction listingId={listing.id} currentStatus={listing.status} />
                      <Link href={`/admin/listings/${listing.id}`} className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
                        {c.actions.view}
                      </Link>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <AdminPager page={page} pageSize={pageSize} total={totalResults} href={buildUrl} />
    </div>
  )
}

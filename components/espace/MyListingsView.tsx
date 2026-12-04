/**
 * Mes annonces (bloc 7), design-ref/espace/MesAnnonces.dc.html. Affichage
 * seul : filtres, recherche et pagination sur les annonces chargées par la page.
 */
import { Link } from '@/i18n/navigation'
import { euros } from '@/lib/copy/home'
import { espaceCommon, myListingsCopy as c } from '@/lib/copy/espace'
import {
  ALL_FILTER_LABEL,
  listingStatusFilters,
  listingStatusOf,
  parseListingStatusFilter,
} from '@/lib/copy/listing-statuses'
import type { MyListing } from './espace-data'
import { EspaceIcon, ListingStatusBadge, ListingThumb, listingSpec } from './EspaceParts'
import { ListingActions } from './ListingActions'
import { BillingButton } from './BillingButton'
import shop from '@/components/shop/shop.module.css'
import e from './espace.module.css'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

const PAGE_SIZES = [25, 50, 100]

export interface MyListingsParams {
  search?: string
  status?: string
  page?: string
  pageSize?: string
}

export interface MyListingsViewProps {
  all: MyListing[]
  params: MyListingsParams
  /** Filtre par type accepté dans l'URL (comportement existant). */
  type: 'unit' | 'lot' | 'item' | null
  subscriptionActive: boolean
  paymentPastDue: boolean
}

export function MyListingsView({ all, params, type, subscriptionActive, paymentPastDue }: MyListingsViewProps) {
  const locale = useLocale() as AppLocale
  // Compteurs réels par statut, sur toutes les annonces du membre.
  const filters = listingStatusFilters().map((f) => ({
    ...f,
    count: all.filter((l) => l.status === f.key).length,
  }))
  const status = parseListingStatusFilter(params.status)
  const search = params.search?.trim() ?? ''

  let rows = status ? all.filter((l) => l.status === status) : all
  if (search) {
    const needle = search.toLowerCase()
    rows = rows.filter((l) => l.searchText.includes(needle))
  }

  // Pagination
  const pageSize = Math.min(parseInt(params.pageSize || '25') || 25, 100)
  const totalResults = rows.length
  const totalPages = Math.ceil(totalResults / pageSize)
  const page = Math.max(1, Math.min(parseInt(params.page || '1') || 1, totalPages || 1))
  const offset = (page - 1) * pageSize
  const pageRows = rows.slice(offset, offset + pageSize)

  function buildUrl(overrides: Record<string, string | null>) {
    const base: Record<string, string> = {}
    if (search) base.search = search
    if (status) base.status = status
    if (type) base.type = type
    if (pageSize !== 25) base.pageSize = String(pageSize)
    const merged: Record<string, string> = { ...base }
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null) delete merged[k]
      else merged[k] = v
    }
    const qs = new URLSearchParams(merged).toString()
    return qs ? `/dashboard/listings?${qs}` : '/dashboard/listings'
  }

  const filtered = !!(search || status || type)

  const pageNumbers = Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
    let n = i + 1
    if (totalPages > 5 && page > 3) {
      n = page - 2 + i
      if (n > totalPages) n = totalPages - (4 - i)
    }
    return n
  })

  return (
    <div className={shop.page}>
      <div className={e.wrap}>
        {/* Paiement en retard : mise à jour de la carte via le portail */}
        {paymentPastDue && (
          <div className={e.banner} role="status">
            <EspaceIcon name="card" />
            <span className={e.bannerText}>
              <b>{c.pastDue.title}</b>
              {c.pastDue.text}
            </span>
            <BillingButton variant="line" label={c.pastDue.cta} />
          </div>
        )}

        {/* Abonnement inactif */}
        {!subscriptionActive && !paymentPastDue && (
          <div className={e.banner} role="status">
            <EspaceIcon name="lock" />
            <span className={e.bannerText}>
              <b>{c.inactive.title}</b>
              {c.inactive.text}
            </span>
            <Link href={c.inactive.cta.href} className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
              {c.inactive.cta.label}
            </Link>
          </div>
        )}

        <div className={e.head}>
          <div>
            <h1 className={e.h1}>{c.title}</h1>
            <p className={e.sub}>{c.count(all.length)}</p>
          </div>
          <div className={e.headActions}>
            {subscriptionActive ? (
              <>
                <Link href={espaceCommon.newLot.href} className={`${shop.btn} ${shop.btnLine}`}>
                  <EspaceIcon name="layers" />
                  {espaceCommon.newLot.label}
                </Link>
                <Link href={espaceCommon.newListing.href} className={`${shop.btn} ${shop.btnGold}`}>
                  <EspaceIcon name="plus" />
                  {espaceCommon.newListing.label}
                </Link>
              </>
            ) : (
              <>
                <button type="button" className={`${shop.btn} ${shop.btnLine}`} disabled>
                  <EspaceIcon name="lock" />
                  {espaceCommon.newLot.label}
                </button>
                <button type="button" className={`${shop.btn} ${shop.btnGold}`} disabled>
                  <EspaceIcon name="lock" />
                  {espaceCommon.newListing.label}
                </button>
              </>
            )}
          </div>
        </div>

        <div className={e.filters}>
          <nav className={`${shop.seg} ${e.segScroll}`} aria-label={c.filtersLabel}>
            <Link href={buildUrl({ status: null, page: null })} aria-current={!status ? 'true' : undefined}>
              {ALL_FILTER_LABEL} <span className={e.segN}>{all.length}</span>
            </Link>
            {filters.map((f) => (
              <Link
                key={f.key}
                href={buildUrl({ status: f.key, page: null })}
                aria-current={status === f.key ? 'true' : undefined}
              >
                {f.filterLabel} <span className={e.segN}>{f.count}</span>
              </Link>
            ))}
          </nav>
          <form method="GET" className={e.searchForm} role="search">
            {status && <input type="hidden" name="status" value={status} />}
            {type && <input type="hidden" name="type" value={type} />}
            <label className={shop.search}>
              <EspaceIcon name="search" small />
              <input
                name="search"
                defaultValue={search}
                aria-label={c.searchLabel}
                placeholder={c.searchPlaceholder}
              />
              <button type="submit" className={e.searchBtn} aria-label={c.searchSubmit}>
                <EspaceIcon name="arrowRight" small />
              </button>
            </label>
          </form>
        </div>

        {pageRows.length === 0 ? (
          <div className={`${shop.panel} ${e.empty} ${e.emptyCenter}`}>
            <p className={e.h3}>{filtered ? c.empty.filteredTitle : c.empty.title}</p>
            <p className={e.emptyText}>{filtered ? c.empty.filteredText : c.empty.text}</p>
            {!filtered && subscriptionActive && (
              <Link href={espaceCommon.newListing.href} className={`${shop.btn} ${shop.btnGold}`}>
                <EspaceIcon name="plus" />
                {c.empty.cta}
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className={`${shop.panel} ${e.table}`}>
              <div className={`${e.thead} ${e.mHide}`} aria-hidden="true">
                <span className={e.cThumb} />
                <span className={e.cMain}>{c.columns.listing}</span>
                <span className={e.cStatus}>{c.columns.status}</span>
                <span className={e.cNum}>{c.columns.views}</span>
                {/* Colonne Contacts masquée tant que contacts_count n'est pas branché. */}
                <span className={e.cPrice}>{c.columns.price}</span>
                <span className={e.cActions} />
              </div>
              <ul className={e.list}>
                {pageRows.map((l) => {
                  const price = l.card.price != null ? euros(Number(l.card.price), locale) : null
                  const spec = listingSpec(l.card)
                  return (
                    <li key={l.card.id} className={e.tr}>
                      <ListingThumb photoUrl={l.card.photoUrl} dim={listingStatusOf(l.status)?.dim} category={l.card.itemCategory} alt={l.title} />
                      <span className={e.cMain}>
                        <Link href={`/dashboard/listings/${l.card.id}`} className={e.rowTitle}>
                          {l.title}
                        </Link>
                        {spec && <span className={e.spec}>{spec}</span>}
                        {l.createdAt && (
                          <span className={`${e.published} ${e.mHide}`}>
                            {espaceCommon.published(l.createdAt)}
                          </span>
                        )}
                        <span className={`${e.rowMeta} ${e.mOnly}`}>
                          <ListingStatusBadge status={l.status} />
                          {price && <span className={e.rowPriceSm}>{price}</span>}
                        </span>
                      </span>
                      <span className={`${e.cStatus} ${e.mHide}`}>
                        <ListingStatusBadge status={l.status} />
                      </span>
                      <span className={`${e.cNum} ${e.mHide}`} aria-label={espaceCommon.views(l.views)}>
                        {l.views}
                      </span>
                      {/* Contacts : à réafficher (colonne et en-tête) quand
                          listings.contacts_count sera mis à jour par la messagerie. */}
                      <span className={`${e.cPrice} ${e.rowPrice} ${e.mHide}`}>{price}</span>
                      <span className={e.cActions}>
                        <ListingActions id={l.card.id} title={l.title} status={l.status} soldAt={l.card.soldAt} showEdit />
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>

            <nav className={`${shop.panel} ${e.pager}`} aria-label={c.pagination.label}>
              <span className={e.pagerGroup}>
                {PAGE_SIZES.map((size) => (
                  <Link
                    key={size}
                    href={buildUrl({ pageSize: size === 25 ? null : String(size), page: null })}
                    className={`${e.pageLink} ${pageSize === size ? e.pageOn : ''}`}
                    aria-current={pageSize === size ? 'true' : undefined}
                  >
                    {size}
                  </Link>
                ))}
                <span className={e.hint}>{c.pagination.perPage}</span>
              </span>
              <span className={e.hint}>
                {c.pagination.range(offset + 1, Math.min(offset + pageSize, totalResults), totalResults)}
              </span>
              {totalPages > 1 && (
                <span className={e.pagerGroup}>
                  {page > 1 && (
                    <Link href={buildUrl({ page: String(page - 1) })} className={e.pageLink} aria-label={c.pagination.prev}>
                      <EspaceIcon name="chevronLeft" small />
                    </Link>
                  )}
                  {pageNumbers.map((n) => (
                    <Link
                      key={n}
                      href={buildUrl({ page: String(n) })}
                      className={`${e.pageLink} ${n === page ? e.pageOn : ''}`}
                      aria-current={n === page ? 'page' : undefined}
                    >
                      {n}
                    </Link>
                  ))}
                  {page < totalPages && (
                    <Link href={buildUrl({ page: String(page + 1) })} className={e.pageLink} aria-label={c.pagination.next}>
                      <EspaceIcon name="chevronRight" small />
                    </Link>
                  )}
                </span>
              )}
            </nav>
          </>
        )}
      </div>
    </div>
  )
}

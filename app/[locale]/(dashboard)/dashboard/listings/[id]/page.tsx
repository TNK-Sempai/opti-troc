import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { localeRedirect } from '@/i18n/server'
import { Link } from '@/i18n/navigation'
import { listingDetailCopy as c } from '@/lib/copy/espace'
import {
  formatCalibre,
  formatShortDate,
  listingCategoryLabels,
  listingCopy,
  listingGenderLabels,
  listingStateLabels,
} from '@/lib/copy/listing'
import { euros } from '@/lib/copy/home'
import { shopCopy } from '@/lib/copy/shop'
import { ListingGallery } from '@/components/marketplace/ListingGallery'
import { OwnerStatusActions } from '@/components/marketplace/OwnerStatusActions'
import { EspaceIcon, ListingStatusBadge } from '@/components/espace/EspaceParts'
import { DeleteListingButton } from '@/components/espace/DeleteListingButton'
import { Icon } from '@/components/shop/ShopIcons'
import { ProductIcon } from '@/components/shop/ProductIcon'
import { SHIPPING_LINE, productPageCopy } from '@/lib/copy/produits'
import { formatExpiry, itemSpecLine, itemState, itemTypeLabel, offerCategoryLabel } from '@/lib/product-categories'
import s from '@/components/shop/shop.module.css'
import e from '@/components/espace/espace.module.css'
import { currentLocale } from '@/i18n/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${c.back.label}`,
}

interface UnitDetails {
  brand: string
  model: string
  reference: string | null
  gender: string
  category: string
  state: string
  color_frame: string | null
  color_lens: string | null
  material: string | null
  size_lens: string | null
  size_bridge: string | null
  size_temple: string | null
  price: number | string
  allow_hand_delivery: boolean | null
  description: string
}

interface LotDetails {
  total_price: number | string
  allow_partial_sale: boolean | null
  description: string
}

/** Produit (bloc 13). */
interface ItemDetails {
  category: string
  item_type: string
  title: string
  brand: string | null
  model: string | null
  reference: string | null
  year: number | null
  condition: string
  expiry_date: string | null
  last_service: string | null
  compatibility: string | null
  color: string | null
  capacity: string | null
  dimensions: string | null
  quantity: number
  price: number | string
  description: string
  allow_hand_delivery: boolean | null
}

interface LotItem {
  id: string
  brand: string
  model: string
  reference: string | null
  state: string
  quantity: number
}

export default async function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const locale = await currentLocale()
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return localeRedirect('/login')

  // Récupérer le listing parent
  const { data: listing } = await supabase
    .from('listings')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (!listing) notFound()

  // Récupérer les photos
  const { data: photos } = await supabase
    .from('listing_photos')
    .select('*')
    .eq('listing_id', id)
    .order('display_order')

  // Récupérer les détails selon le type
  let unit: UnitDetails | null = null
  let lot: LotDetails | null = null
  let lotItems: LotItem[] = []
  let item: ItemDetails | null = null

  if (listing.listing_type === 'item') {
    const { data } = await supabase
      .from('item_listings')
      .select('*')
      .eq('listing_id', id)
      .single()
    item = data as ItemDetails | null
  } else if (listing.listing_type === 'unit') {
    const { data } = await supabase
      .from('unit_listings')
      .select('*')
      .eq('listing_id', id)
      .single()
    unit = data as UnitDetails | null
  } else {
    const { data: lotData } = await supabase
      .from('lot_listings')
      .select('*')
      .eq('listing_id', id)
      .single()

    const { data: items } = await supabase
      .from('lot_items')
      .select('*')
      .eq('lot_id', id)
      .order('display_order')

    lot = lotData as LotDetails | null
    lotItems = (items as LotItem[] | null) ?? []
  }

  if (!unit && !lot && !item) notFound()

  const lotBrands = new Set(lotItems.map((i) => i.brand))
  const title = item
    ? item.title
    : unit
    ? `${unit.brand} ${unit.model}`.trim()
    : listingCopy.lotTitle(lotBrands.size === 1 ? [...lotBrands][0] : null)
  const calibre = unit ? formatCalibre(unit.size_lens, unit.size_bridge, unit.size_temple) : null
  const price = item ? Number(item.price) : unit ? Number(unit.price) : Number(lot?.total_price)
  const subline = item
    ? itemSpecLine({ ...item, year: item.year }) ?? ''
    : unit
    ? [unit.reference, calibre].filter(Boolean).join(' · ')
    : lotItems.length > 0
      ? shopCopy.card.lotSpec(lotItems.reduce((n, i) => n + (i.quantity ?? 0), 0), lotItems.length)
      : ''

  const ps = productPageCopy.specs
  const state = item ? itemState(item.category, item.condition) : null
  const specs: { k: string; v: string; mono?: boolean }[] = item
    ? [
        {
          k: ps.categoryType,
          v: [offerCategoryLabel(item.category), itemTypeLabel(item.category, item.item_type)].filter(Boolean).join(' · '),
        },
        ...(item.brand || item.model ? [{ k: ps.brandModel, v: [item.brand, item.model].filter(Boolean).join(' ') }] : []),
        ...(item.reference ? [{ k: ps.reference, v: item.reference, mono: true }] : []),
        ...(item.year ? [{ k: ps.year, v: String(item.year), mono: true }] : []),
        ...(item.color ? [{ k: ps.color, v: item.color }] : []),
        ...(item.capacity ? [{ k: ps.capacity, v: item.capacity }] : []),
        ...(item.dimensions ? [{ k: ps.dimensions, v: item.dimensions }] : []),
        ...(item.compatibility ? [{ k: ps.compatibility, v: item.compatibility }] : []),
        ...(state ? [{ k: ps.state, v: productPageCopy.stateWithDefinition(state.label, state.definition) }] : []),
        ...(item.last_service ? [{ k: ps.lastService, v: item.last_service }] : []),
        ...(formatExpiry(item.expiry_date) ? [{ k: ps.expiry, v: formatExpiry(item.expiry_date)!, mono: true }] : []),
        { k: ps.quantity, v: String(item.quantity), mono: true },
      ]
    : unit
    ? [
        { k: c.brand, v: unit.brand },
        { k: c.model, v: unit.model },
        ...(unit.reference ? [{ k: c.reference, v: unit.reference, mono: true }] : []),
        { k: c.gender, v: listingGenderLabels[unit.gender] ?? unit.gender },
        { k: c.category, v: listingCategoryLabels[unit.category] ?? unit.category },
        { k: c.state, v: listingStateLabels[unit.state] ?? unit.state },
        ...(calibre ? [{ k: c.calibre, v: calibre + c.calibreUnit, mono: true }] : []),
        ...(unit.color_frame ? [{ k: c.colorFrame, v: unit.color_frame }] : []),
        ...(unit.color_lens ? [{ k: c.colorLens, v: unit.color_lens }] : []),
        ...(unit.material ? [{ k: c.material, v: unit.material }] : []),
      ]
    : []

  const description = unit?.description || lot?.description || item?.description

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <nav aria-label={c.back.label} className={s.crumbs}>
          <Link href={c.back.href} className={s.back}>
            <Icon name="chevronLeft" small />
            {c.back.label}
          </Link>
        </nav>

        <div className={s.product}>
          <div className={s.aMedia}>
            <ListingGallery
              title={title}
              photos={photos ?? []}
              fallback={
                item ? (
                  <span className={s.productMedia}>
                    <ProductIcon category={item.category} />
                  </span>
                ) : undefined
              }
            />
          </div>

          <aside className={s.aBuy}>
            <div>
              <div className={s.badges}>
                <ListingStatusBadge status={listing.status} />
                {unit && listingStateLabels[unit.state] && <span className={s.badge}>{listingStateLabels[unit.state]}</span>}
                {state && <span className={s.badge}>{state.label}</span>}
                {item && <span className={s.badge}>{offerCategoryLabel(item.category)}</span>}
              </div>
              <h1 className={`${s.h1} ${s.productTitle}`}>{title}</h1>
              {subline && <div className={s.subline}>{subline}</div>}
            </div>

            {Number.isFinite(price) && (
              <div className={s.priceLine}>
                <span className={s.bigPrice}>{euros(price, locale)}</span>
              </div>
            )}

            <div className={s.actions}>
              <OwnerStatusActions listingId={listing.id} status={listing.status} soldAt={listing.sold_at} />
              <div className={e.headActions}>
                <Link href={`/dashboard/listings/${listing.id}/edit`} className={`${s.btn} ${s.btnLine}`}>
                  <EspaceIcon name="edit" small />
                  {c.edit}
                </Link>
                <DeleteListingButton listingId={listing.id} className={`${s.btn} ${e.dangerBtn}`} />
              </div>
            </div>

            <div className={`${s.panel} ${e.detailFacts}`}>
              <span className={e.detailFact}>
                <span className={e.stat}>
                  <EspaceIcon name="eye" small />
                  {c.views}
                </span>
                <b className={e.mono}>{listing.views_count || 0}</b>
              </span>
              {listing.created_at && (
                <span className={e.detailFact}>
                  <span className={e.stat}>
                    <EspaceIcon name="clock" small />
                    {c.createdOn}
                  </span>
                  <b>{formatShortDate(listing.created_at, locale)}</b>
                </span>
              )}
              {(unit?.allow_hand_delivery || item?.allow_hand_delivery) && <span className={e.hint}>{c.handDelivery}</span>}
              {listing.allow_shipping && <span className={e.hint}>{SHIPPING_LINE}</span>}
              {lot?.allow_partial_sale && <span className={e.hint}>{c.partialSale}</span>}
            </div>
          </aside>

          <div className={s.aInfo}>
            {specs.length > 0 && (
              <section aria-labelledby="details-produit">
                <h2 id="details-produit" className={`${s.h2} ${s.blockTitle}`}>
                  {c.specsTitle}
                </h2>
                <dl className={`${s.panel} ${s.specs}`}>
                  {specs.map((spec) => (
                    <div key={spec.k} className={s.specRow}>
                      <dt>{spec.k}</dt>
                      <dd className={spec.mono ? s.mono : undefined}>{spec.v}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {lotItems.length > 0 && (
              <section className={specs.length > 0 ? s.sectionGap : undefined} aria-labelledby="articles-lot">
                <h2 id="articles-lot" className={`${s.h2} ${s.blockTitle}`}>
                  {c.lotItems(lotItems.length)}
                </h2>
                <ul className={`${s.panel} ${s.lotItems}`}>
                  {lotItems.map((item) => (
                    <li key={item.id}>
                      <div className={s.lotItem}>
                        <span>
                          <span className={s.cardT}>{`${item.brand} ${item.model}`.trim()}</span>
                          <span className={`${s.cardSpec} ${s.block}`}>
                            {[item.reference, listingStateLabels[item.state]].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span className={s.mono}>{c.quantity(item.quantity)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {description && (
              <section className={s.sectionGap} aria-labelledby="description">
                <h2 id="description" className={`${s.h2} ${s.blockTitle}`}>
                  {unit ? c.description : c.lotDescription}
                </h2>
                <p className={s.description}>{description}</p>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

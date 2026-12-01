import type { ReactNode } from 'react'
import Link from 'next/link'
import { FrameDrawing, FRAME_COLORS } from '@/components/brand/FrameDrawing'
import { listingCategoryLabels, listingGenderLabels, listingStateLabels, listingTypeLabels } from '@/lib/copy/listing'
import { shopCopy } from '@/lib/copy/shop'
import type { HomeListingCard } from '@/components/homepage/home-data'
import type { ShopFilters } from './shop-data'
import { ShopCard } from './ShopCard'
import { Icon } from './ShopIcons'
import s from './shop.module.css'

/** Lien /shop avec les filtres courants, moins les clés retirées. */
export function shopHref(f: ShopFilters, overrides: Record<string, string | null> = {}) {
  const base: Record<string, string | null> = {
    search: f.search,
    type: f.type,
    brand: f.brand,
    model: f.model,
    gender: f.gender,
    category: f.category,
    state: f.state,
    minPrice: f.minPrice !== null ? String(f.minPrice) : null,
    maxPrice: f.maxPrice !== null ? String(f.maxPrice) : null,
    sort: f.sort === 'recent' ? null : f.sort,
    view: f.view === 'grid' ? null : f.view,
  }
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...base, ...overrides })) {
    if (value) params.set(key, value)
  }
  const query = params.toString()
  return query ? `/shop?${query}` : '/shop'
}

export function ShopSearchForm({ filters }: { filters: ShopFilters | null }) {
  // Les autres filtres sont gardés en champs cachés : la recherche s'y ajoute.
  const keep: [string, string | null][] = filters
    ? [
        ['type', filters.type],
        ['brand', filters.brand],
        ['model', filters.model],
        ['gender', filters.gender],
        ['category', filters.category],
        ['state', filters.state],
        ['minPrice', filters.minPrice !== null ? String(filters.minPrice) : null],
        ['maxPrice', filters.maxPrice !== null ? String(filters.maxPrice) : null],
        ['sort', filters.sort === 'recent' ? null : filters.sort],
        ['view', filters.view === 'grid' ? null : filters.view],
      ]
    : []

  return (
    <form role="search" action="/shop" method="get" className={s.search}>
      <Icon name="search" />
      <input
        type="search"
        name="search"
        aria-label={shopCopy.search.label}
        placeholder={shopCopy.search.placeholder}
        defaultValue={filters?.search ?? ''}
        autoComplete="off"
      />
      {keep.map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
    </form>
  )
}

export function ActiveChips({ filters }: { filters: ShopFilters }) {
  const { chips } = shopCopy
  const items: { key: string; label: string; remove: Record<string, null> }[] = []
  if (filters.search) items.push({ key: 'search', label: chips.search(filters.search), remove: { search: null } })
  if (filters.type) items.push({ key: 'type', label: listingTypeLabels[filters.type], remove: { type: null } })
  if (filters.brand) items.push({ key: 'brand', label: filters.brand, remove: { brand: null, model: null } })
  if (filters.model) items.push({ key: 'model', label: filters.model, remove: { model: null } })
  if (filters.category) {
    items.push({ key: 'category', label: listingCategoryLabels[filters.category], remove: { category: null } })
  }
  if (filters.gender) items.push({ key: 'gender', label: listingGenderLabels[filters.gender], remove: { gender: null } })
  if (filters.state) items.push({ key: 'state', label: listingStateLabels[filters.state], remove: { state: null } })
  if (filters.minPrice !== null || filters.maxPrice !== null) {
    items.push({
      key: 'price',
      label: chips.price(filters.minPrice?.toString(), filters.maxPrice?.toString()),
      remove: { minPrice: null, maxPrice: null },
    })
  }
  if (items.length === 0) return null

  return (
    <ul className={s.chips} aria-label={chips.label}>
      {items.map((item) => (
        <li key={item.key}>
          <Link href={shopHref(filters, item.remove)} className={s.chipX} aria-label={chips.remove(item.label)} scroll={false}>
            {item.label}
            <Icon name="close" small />
          </Link>
        </li>
      ))}
      <li>
        <Link href={shopHref(filters, Object.fromEntries(items.flatMap((i) => Object.keys(i.remove)).map((k) => [k, null])))} className={`${s.link} ${s.textBtn}`} scroll={false}>
          {shopCopy.filters.clear}
        </Link>
      </li>
    </ul>
  )
}

export function LaunchBox() {
  const { launch } = shopCopy
  return (
    <div className={s.empty}>
      <span className={s.emptyIll}>
        <FrameDrawing shape="pantos" color={FRAME_COLORS.gold} label={launch.frameLabel} />
      </span>
      <h2 className={`${s.h2} ${s.emptyTitle}`}>{launch.title}</h2>
      <p className={`${s.muted} ${s.emptyText}`}>{launch.text}</p>
      <div className={s.emptyActions}>
        <Link href={launch.search.href} className={`${s.btn} ${s.btnGold}`}>
          {launch.search.label}
        </Link>
        <Link href={launch.publish.href} className={`${s.btn} ${s.btnLine}`}>
          {launch.publish.label}
        </Link>
      </div>
    </div>
  )
}

export function NoResults() {
  const { empty } = shopCopy
  return (
    <div className={s.empty}>
      <h2 className={`${s.h2} ${s.emptyTitle}`}>{empty.title}</h2>
      <p className={`${s.muted} ${s.emptyText}`}>{empty.text}</p>
      <div className={s.emptyActions}>
        <Link href={empty.reset.href} className={`${s.btn} ${s.btnLine}`}>
          {empty.reset.label}
        </Link>
        <Link href={empty.search.href} className={`${s.btn} ${s.btnGold}`}>
          {empty.search.label}
        </Link>
      </div>
    </div>
  )
}

export function PromoBand() {
  const { promo } = shopCopy
  return (
    <li className={s.promo}>
      <span className={s.promoIcon}>
        <Icon name="searchPlus" />
      </span>
      <span className={s.promoText}>
        <span className={s.promoTitle}>{promo.title}</span>
        <span className={s.promoSub}>{promo.text}</span>
      </span>
      <Link href={promo.cta.href} className={`${s.btn} ${s.btnGold}`}>
        {promo.cta.label}
      </Link>
    </li>
  )
}

interface CardGridProps {
  cards: HomeListingCard[]
  showPrices: boolean
  /** Insère l'encart "Pas le bon calibre" après la 6e carte. */
  withPromo?: boolean
  className?: string
  /** URL de la liste, transmise aux fiches pour le retour. */
  from?: string | null
}

export function CardGrid({ cards, showPrices, withPromo = false, className = '', from = null }: CardGridProps) {
  return (
    <ul className={`${s.g3} ${s.stagger} ${className}`}>
      {cards.map((card, index) => (
        <FragmentWithPromo key={card.id} promo={withPromo && index === 5 && cards.length > 6}>
          <li>
            <ShopCard card={card} showPrices={showPrices} from={from} />
          </li>
        </FragmentWithPromo>
      ))}
      {withPromo && cards.length > 0 && cards.length <= 6 && <PromoBand />}
    </ul>
  )
}

function FragmentWithPromo({ promo, children }: { promo: boolean; children: ReactNode }) {
  return (
    <>
      {children}
      {promo && <PromoBand />}
    </>
  )
}

export function CardRows({ cards, showPrices, from = null }: { cards: HomeListingCard[]; showPrices: boolean; from?: string | null }) {
  return (
    <ul className={`${s.rows} ${s.panel}`}>
      {cards.map((card) => (
        <li key={card.id}>
          <ShopCard card={card} showPrices={showPrices} variant="row" from={from} />
        </li>
      ))}
    </ul>
  )
}

export function SoldSection({ cards, showPrices, from = null }: { cards: HomeListingCard[]; showPrices: boolean; from?: string | null }) {
  if (cards.length === 0) return null
  return (
    <section className={s.section} aria-labelledby="vendues-recemment">
      <div className={s.sectionHead}>
        <div>
          <h2 id="vendues-recemment" className={`${s.h2} ${s.sectionTitle}`}>
            {shopCopy.sold.title}
          </h2>
          <p className={`${s.hint} ${s.sectionSub}`}>
            {shopCopy.sold.text}
          </p>
        </div>
      </div>
      <ul className={`${s.g4} ${s.hscroll}`}>
        {cards.map((card) => (
          <li key={card.id}>
            <ShopCard card={card} showPrices={showPrices} sold from={from} />
          </li>
        ))}
      </ul>
    </section>
  )
}

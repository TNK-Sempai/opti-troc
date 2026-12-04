import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { FrameDrawing, FRAME_COLORS } from '@/components/brand/FrameDrawing'
import { isItemCategory, type OfferCategoryKey } from '@/lib/product-categories'
import type { HomeListingCard } from '@/components/homepage/home-data'
import type { ShopFilters } from './shop-data'
import { ShopCard } from './ShopCard'
import { Icon } from './ShopIcons'
import s from './shop.module.css'
import { useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { useLabels } from '@/lib/i18n/labels'

/** Lien /shop avec les filtres courants, moins les clés retirées. */
export function shopHref(f: ShopFilters, overrides: Record<string, string | null> = {}) {
  const base: Record<string, string | null> = {
    search: f.search,
    type: f.type,
    brand: f.brand,
    model: f.model,
    gender: f.gender,
    category: f.category,
    categorie: f.itemCategory,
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

/** Catégorie affichée par les pastilles, d'après les filtres. */
export function currentOfferCategory(f: ShopFilters | null): OfferCategoryKey | null {
  if (!f) return null
  if (f.itemCategory) return f.itemCategory
  if (f.type === 'unit') return 'monture'
  if (f.type === 'lot') return 'lot'
  return null
}

/** Filtres propres aux montures, retirés quand on change de catégorie. */
const UNIT_ONLY_RESET = { brand: null, model: null, gender: null, category: null, state: null }

function categoryParams(key: OfferCategoryKey | null): Record<string, string | null> {
  if (key === 'monture') return { type: 'unit', categorie: null }
  if (key === 'lot') return { type: 'lot', categorie: null, ...UNIT_ONLY_RESET }
  if (key && isItemCategory(key)) return { type: 'item', categorie: key, ...UNIT_ONLY_RESET }
  return { type: null, categorie: null, ...UNIT_ONLY_RESET }
}

/** Pastilles Tout, Montures, Lots, Accessoires, Entretien, Pièces détachées, Matériel. */
export function CategoryPills({ filters }: { filters: ShopFilters | null }) {
  const { OFFER_CATEGORIES } = useCopy('product-categories')
  const { shopCopy } = useCopy('shop')
  const current = currentOfferCategory(filters)
  const href = (key: OfferCategoryKey | null) =>
    filters ? shopHref(filters, { ...categoryParams(key), page: null }) : shopHref(EMPTY_FILTERS, categoryParams(key))
  return (
    <nav aria-label={shopCopy.categories.label} className={s.catPills}>
      <Link href={href(null)} className={s.chip} aria-current={current === null ? 'page' : undefined} scroll={false}>
        {shopCopy.categories.all}
      </Link>
      {OFFER_CATEGORIES.map((c) => (
        <Link
          key={c.key}
          href={href(c.key as OfferCategoryKey)}
          className={s.chip}
          aria-current={current === c.key ? 'page' : undefined}
          scroll={false}
        >
          {c.pill}
        </Link>
      ))}
    </nav>
  )
}

const EMPTY_FILTERS: ShopFilters = {
  search: null,
  type: null,
  itemCategory: null,
  brand: null,
  model: null,
  gender: null,
  category: null,
  state: null,
  minPrice: null,
  maxPrice: null,
  sort: 'recent',
  view: 'grid',
  page: 1,
}

export function ShopSearchForm({ filters }: { filters: ShopFilters | null }) {
  const { shopCopy } = useCopy('shop')
  // Les autres filtres sont gardés en champs cachés : la recherche s'y ajoute.
  const keep: [string, string | null][] = filters
    ? [
        ['type', filters.type],
        ['brand', filters.brand],
        ['model', filters.model],
        ['gender', filters.gender],
        ['category', filters.category],
        ['categorie', filters.itemCategory],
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
  const labels = useCopy('listing') as unknown as Record<'listingCategoryLabels' | 'listingGenderLabels' | 'listingStateLabels' | 'listingTypeLabels', Record<string, string>>
  const { listingCategoryLabels, listingGenderLabels, listingStateLabels, listingTypeLabels } = labels
  const { shopCopy } = useCopy('shop')
  const { chips } = shopCopy
  const t = useTranslations('shop.shopCopy.chips')
  const L = useLabels()
  const items: { key: string; label: string; remove: Record<string, null> }[] = []
  if (filters.search) items.push({ key: 'search', label: t('search', { value: filters.search }), remove: { search: null } })
  if (filters.type) {
    // Produit : la catégorie (Accessoires...) plutôt que « Produit ».
    const label = (filters.itemCategory && L.offerCategoryLabel(filters.itemCategory)) || listingTypeLabels[filters.type]
    items.push({ key: 'type', label, remove: { type: null, categorie: null } })
  }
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
      label: t('price', {
        mode: filters.minPrice !== null && filters.maxPrice !== null ? 'both' : filters.minPrice !== null ? 'min' : 'max',
        min: filters.minPrice?.toString() ?? '',
        max: filters.maxPrice?.toString() ?? '',
      }),
      remove: { minPrice: null, maxPrice: null },
    })
  }
  if (items.length === 0) return null

  return (
    <ul className={s.chips} aria-label={chips.label}>
      {items.map((item) => (
        <li key={item.key}>
          <Link href={shopHref(filters, item.remove)} className={s.chipX} aria-label={t('remove', { label: item.label })} scroll={false}>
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
  const { shopCopy } = useCopy('shop')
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
  const { shopCopy } = useCopy('shop')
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
  const { shopCopy } = useCopy('shop')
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
  const { shopCopy } = useCopy('shop')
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

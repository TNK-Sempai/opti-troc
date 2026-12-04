import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { BreadcrumbJsonLd } from '@/components/seo/JsonLd'
import { Link } from '@/i18n/navigation'
import { getValidatedUser } from '@/lib/auth-helpers'
import { getCopy } from '@/i18n/server'
import { getLabels } from '@/lib/i18n/labels'
import { ClientMessages } from '@/components/i18n/ClientMessages'
import type { Messages } from '@/i18n/messages'
import {
  countActiveFilters,
  countActiveListings,
  loadBrands,
  loadLaunchListings,
  loadShopListings,
  loadSold,
  parseShopParams,
  SHOP_LISTINGS_THRESHOLD,
  type ShopSearchParams,
} from '@/components/shop/shop-data'
import {
  ActiveChips,
  CategoryPills,
  CardGrid,
  CardRows,
  LaunchBox,
  NoResults,
  ShopSearchForm,
  SoldSection,
  shopHref,
} from '@/components/shop/ShopSections'
import { ShopFilterAside, ShopFilters, SortSelect, ViewToggle } from '@/components/shop/ShopControls'
import { Icon } from '@/components/shop/ShopIcons'
import s from '@/components/shop/shop.module.css'

export const dynamic = 'force-dynamic'

/**
 * /shop : titre et canonique propres à la catégorie (pastilles). Recherche,
 * filtres, tri, page et paramètres de suivi ne changent pas la canonique.
 */
export async function generateMetadata({ searchParams }: { searchParams: Promise<ShopSearchParams> }): Promise<Metadata> {
  const f = parseShopParams(await searchParams)
  const [{ seoCopy }, { shopMeta }] = await Promise.all([getCopy('seo'), getCopy('shop')])
  const cats = seoCopy.shopCategories
  if (f.itemCategory) {
    return pageMetadataForRequest({ ...cats[f.itemCategory], path: `/shop?type=item&categorie=${f.itemCategory}`, image: 'annonces' })
  }
  if (f.type === 'unit' || f.type === 'lot') {
    return pageMetadataForRequest({ ...cats[f.type], path: `/shop?type=${f.type}`, image: 'annonces' })
  }
  return pageMetadataForRequest({ title: shopMeta.title, description: shopMeta.description, path: '/shop', image: 'annonces' })
}

/**
 * Titre selon le filtre : catégorie de produit, type d'annonce ou catégorie
 * de monture (intitulés : shop.shopCopy.titles).
 */
function shopTitle(
  titles: Messages['shop']['shopCopy']['titles'],
  category: string | null,
  type: string | null,
  itemLabel: string | null
): string {
  if (itemLabel) return itemLabel
  if (type === 'lot') return titles.lot
  if (category === 'vue') return titles.vue
  if (category === 'solaires') return titles.solaires
  if (category === 'sport') return titles.sport
  if (type === 'unit') return titles.unit
  if (type === 'item') return titles.items
  return titles.all
}

// Les filtres (composants client) lisent les textes de /shop et des annonces.
export default function ShopPage(props: { searchParams: Promise<ShopSearchParams> }) {
  return (
    <ClientMessages namespaces={['shop', 'listing']}>
      <ShopPageContent {...props} />
    </ClientMessages>
  )
}

async function ShopPageContent({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const params = await searchParams
  const filters = parseShopParams(params)

  const [validatedUser, totalActive, { seoCopy }, { shopCopy }, L] = await Promise.all([
    getValidatedUser(),
    countActiveListings(),
    getCopy('seo'),
    getCopy('shop'),
    getLabels(),
  ])
  const showPrices = validatedUser?.isValidated ?? false
  // Même seuil que l'accueil : sous 6 annonces actives, état de lancement.
  const launch = totalActive < SHOP_LISTINGS_THRESHOLD
  const title = shopTitle(shopCopy.titles, filters.category, filters.type, L.offerCategoryLabel(filters.itemCategory))
  // Fil d'Ariane structuré : Accueil > Annonces (> catégorie choisie).
  const breadcrumb = (
    <BreadcrumbJsonLd
      items={[
        { name: seoCopy.breadcrumbs.home, path: '/' },
        { name: seoCopy.breadcrumbs.shop, path: '/shop' },
        ...(filters.type ? [{ name: title }] : []),
      ]}
    />
  )

  const crumbs = (
    <nav aria-label={shopCopy.breadcrumbLabel} className={`${s.crumbs} ${s.mHide}`}>
      <Link href={shopCopy.home.href}>{shopCopy.home.label}</Link>
      <Icon name="chevronRight" small />
      <span aria-current="page">{shopCopy.current}</span>
    </nav>
  )

  if (launch) {
    const cards = await loadLaunchListings()
    return (
      <div className={s.page}>
        {breadcrumb}
        <div className={s.wrap}>
          {crumbs}
          <div className={s.head}>
            <div>
              <h1 className={`${s.h1} ${s.title}`}>{title}</h1>
              <p className={`${s.muted} ${s.subtitle}`}>{shopCopy.subtitle}</p>
            </div>
          </div>
          <CategoryPills filters={filters} />
          <ShopSearchForm filters={null} />
          {cards.length > 0 && <CardGrid cards={cards} showPrices={showPrices} className={s.launchGrid} from="/shop" />}
          <LaunchBox />
        </div>
      </div>
    )
  }

  const [{ cards, hasMore }, brands, sold] = await Promise.all([
    loadShopListings(filters),
    loadBrands(),
    loadSold(),
  ])
  // URL actuelle de la liste (filtres et pagination), pour le retour depuis une fiche.
  const returnTo = shopHref(filters, { page: filters.page > 1 ? String(filters.page) : null })
  const filterValues = {
    type: filters.type,
    brand: filters.brand,
    gender: filters.gender,
    category: filters.category,
    state: filters.state,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
  }

  return (
    <div className={s.page}>
      {breadcrumb}
      <div className={s.wrap}>
        {crumbs}
        <div className={s.head}>
          <div>
            <h1 className={`${s.h1} ${s.title}`}>{title}</h1>
            <p className={`${s.muted} ${s.subtitle}`}>{shopCopy.subtitle}</p>
          </div>
          <div className={`${s.controls} ${s.tHide}`}>
            <SortSelect value={filters.sort} />
            <ViewToggle view={filters.view} />
          </div>
        </div>

        <CategoryPills filters={filters} />
        <ShopFilters
          brands={brands}
          values={filterValues}
          activeCount={countActiveFilters(filters)}
          sort={filters.sort}
        />
        <ShopSearchForm filters={filters} />
        <ActiveChips filters={filters} />

        <div className={s.split}>
          <ShopFilterAside brands={brands} values={filterValues} />
          <div className={s.results}>
            {cards.length === 0 ? (
              <NoResults />
            ) : filters.view === 'list' ? (
              <CardRows cards={cards} showPrices={showPrices} from={returnTo} />
            ) : (
              <CardGrid cards={cards} showPrices={showPrices} withPromo from={returnTo} />
            )}

            {hasMore && (
              <div className={s.more}>
                <Link
                  href={shopHref(filters, { page: String(filters.page + 1) })}
                  className={`${s.btn} ${s.btnLine}`}
                  scroll={false}
                >
                  {shopCopy.more}
                </Link>
              </div>
            )}

            <SoldSection cards={sold} showPrices={showPrices} from={returnTo} />
          </div>
        </div>
      </div>
    </div>
  )
}

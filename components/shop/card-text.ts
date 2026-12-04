/**
 * Textes d'une carte d'annonce (liste /shop, fiche, connexion), dans la
 * langue de la page. Les aides de ShopCard reçoivent cet objet au lieu de
 * lire lib/copy en français.
 *   composant          : const x = useCardText()
 *   serveur asynchrone : const x = await getCardText()
 */
import { useLocale, useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { useCopy } from '@/i18n/use-copy'
import { currentLocale, getCopy } from '@/i18n/server'
import { useLabels, getLabels, type Labels } from '@/lib/i18n/labels'
import { formatDate } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'
import type { HomeListingCard } from '@/components/homepage/home-data'

type Translate = (key: string, values?: Record<string, string | number>) => string

export interface CardText {
  locale: AppLocale
  L: Labels
  untitled: string
  priceNote: string
  priceHidden: string
  photoMissing: string
  lotBadge: string
  stateLabels: Record<string, string>
  countryLabels: Record<string, string>
  t: Translate
}

function make(
  locale: AppLocale,
  L: Labels,
  t: Translate,
  listing: { listingCopy: { untitled: string; sold: { priceNote: string } }; listingStateLabels: Record<string, string> },
  shop: { shopCopy: { card: { priceHidden: string; photoMissing: string } } },
  home: { homeListings: { lotBadge: string }; countryLabels: Record<string, string> }
): CardText {
  return {
    locale,
    L,
    t,
    untitled: listing.listingCopy.untitled,
    priceNote: listing.listingCopy.sold.priceNote,
    priceHidden: shop.shopCopy.card.priceHidden,
    photoMissing: shop.shopCopy.card.photoMissing,
    lotBadge: home.homeListings.lotBadge,
    stateLabels: listing.listingStateLabels,
    countryLabels: home.countryLabels,
  }
}

export function useCardText(): CardText {
  const locale = useLocale() as AppLocale
  const t = useTranslations() as unknown as Translate
  return make(locale, useLabels(), t, useCopy('listing'), useCopy('shop'), useCopy('home'))
}

export async function getCardText(): Promise<CardText> {
  const [locale, L, t, listing, shop, home] = await Promise.all([
    currentLocale(),
    getLabels(),
    getTranslations(),
    getCopy('listing'),
    getCopy('shop'),
    getCopy('home'),
  ])
  return make(locale, L, t as unknown as Translate, listing, shop, home)
}

/** Titre d'une carte : titre du produit, « Lot <marque> », ou marque et modèle. */
export function cardTitleIn(card: HomeListingCard, x: CardText): string {
  if (card.type === 'item') return card.itemTitle || x.untitled
  if (card.type === 'lot') return x.t('listing.listingCopy.lotTitle', { hasBrand: card.brand ? 'yes' : 'no', brand: card.brand ?? '' })
  return [card.brand, card.model].filter(Boolean).join(' ') || x.untitled
}

/** Ligne d'information : produit, pièces et références d'un lot, ou calibre. */
export function cardSpecIn(card: HomeListingCard, x: CardText): string | null {
  if (card.type === 'item') return card.itemSpec
  if (card.type === 'lot') return card.lotRefs > 0 ? x.t('shop.shopCopy.card.lotSpec', { pieces: card.lotPieces, refs: card.lotRefs }) : null
  return card.calibre
}

/** Ville, sinon pays. */
export function placeIn(card: HomeListingCard, x: CardText): string {
  return card.city || (card.country ? x.countryLabels[card.country] ?? card.country : '')
}

/** « Vendue aujourd'hui », « Vendue hier », sinon la date courte. */
export function soldWhenIn(card: HomeListingCard, x: CardText): string {
  if (!card.soldAt) return ''
  const day = (d: Date) => formatDate(d, {}, x.locale)
  const sold = new Date(card.soldAt)
  const now = new Date()
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  // Accord : « Vendu » pour un lot ou un produit, « Vendue » pour une monture.
  const lot = card.type !== 'unit' ? 'yes' : 'no'
  if (day(sold) === day(now)) return x.t('shop.shopCopy.sold.today', { lot })
  if (day(sold) === day(yesterday)) return x.t('shop.shopCopy.sold.yesterday', { lot })
  return day(sold)
}

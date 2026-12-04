import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { countryLabels, euros, homeListings } from '@/lib/copy/home'
import { listingCopy, listingStateLabels, NEW_STATES } from '@/lib/copy/listing'
import { shopCopy } from '@/lib/copy/shop'
import { RESERVED_STATUS, listingStatusLabel } from '@/lib/copy/listing-statuses'
import type { HomeListingCard } from '@/components/homepage/home-data'
import { Icon } from './ShopIcons'
import { ProductIcon } from './ProductIcon'
import { ITEM_CATEGORIES, isItemCategory, itemState } from '@/lib/product-categories'
import { listingHref } from './return-link'
import s from './shop.module.css'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

export interface ShopCardProps {
  card: HomeListingCard
  /** Prix visibles seulement pour les membres validés (règle existante). */
  showPrices: boolean
  /** Annonce vendue : badge Vendue, prix grisé, mention de la date. */
  sold?: boolean
  variant?: 'grid' | 'row'
  /** URL de la liste d'origine, pour le lien Retour aux résultats de la fiche. */
  from?: string | null
}

export function cardTitle(card: HomeListingCard) {
  if (card.type === 'item') return card.itemTitle || listingCopy.untitled
  if (card.type === 'lot') return listingCopy.lotTitle(card.brand)
  return [card.brand, card.model].filter(Boolean).join(' ') || listingCopy.untitled
}

function cardSpec(card: HomeListingCard) {
  if (card.type === 'item') return card.itemSpec
  if (card.type === 'lot') return card.lotRefs > 0 ? shopCopy.card.lotSpec(card.lotPieces, card.lotRefs) : null
  return card.calibre
}

function placeOf(card: HomeListingCard) {
  return card.city || (card.country ? countryLabels[card.country] ?? card.country : '')
}

/** "Vendue aujourd'hui", "Vendue hier", sinon la date courte. */
function soldWhen(card: HomeListingCard) {
  if (!card.soldAt) return ''
  const day = (d: Date) => d.toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })
  const sold = new Date(card.soldAt)
  const now = new Date()
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  // Accord : « Vendu » pour un lot ou un produit, « Vendue » pour une monture.
  const lot = card.type !== 'unit'
  if (day(sold) === day(now)) return shopCopy.sold.today(lot)
  if (day(sold) === day(yesterday)) return shopCopy.sold.yesterday(lot)
  return day(sold)
}

function Badge({ card, sold }: { card: HomeListingCard; sold: boolean }) {
  if (sold) return <span className={`${s.badge} ${s.badgeSold}`}>{listingCopy.sold.priceNote}</span>
  if (card.status === RESERVED_STATUS) {
    return <span className={`${s.badge} ${s.badgeGold}`}>{listingStatusLabel(RESERVED_STATUS)}</span>
  }
  if (card.type === 'item') {
    const state = itemState(card.itemCategory, card.state)
    if (!state) return null
    const first = isItemCategory(card.itemCategory) && ITEM_CATEGORIES[card.itemCategory].states[0]?.value === state.value
    return <span className={`${s.badge} ${first ? s.badgeOk : ''}`}>{state.label}</span>
  }
  if (card.type === 'lot') {
    return <span className={s.badge}>{card.lotPieces > 0 ? `${homeListings.lotBadge} · ${card.lotPieces}` : homeListings.lotBadge}</span>
  }
  if (!card.state || !listingStateLabels[card.state]) return null
  return (
    <span className={`${s.badge} ${NEW_STATES.includes(card.state) ? s.badgeOk : ''}`}>
      {listingStateLabels[card.state]}
    </span>
  )
}

function Price({ card, showPrices }: { card: HomeListingCard; showPrices: boolean }) {
  const locale = useLocale() as AppLocale
  if (showPrices && card.price != null) return <span className={s.price}>{euros(Number(card.price), locale)}</span>
  return <span className={s.priceHidden}>{shopCopy.card.priceHidden}</span>
}

export function ShopCard({ card, showPrices, sold = false, variant = 'grid', from = null }: ShopCardProps) {
  const title = cardTitle(card)
  const spec = cardSpec(card)
  const where = sold ? soldWhen(card) : placeOf(card)
  const href = listingHref(card.id, from)

  if (variant === 'row') {
    return (
      <Link href={href} className={s.row}>
        <span className={s.rowMedia}>
          {card.photoUrl ? (
            <Image src={card.photoUrl} alt={title} fill sizes="112px" />
          ) : (
            card.type === 'item' && (
              <span className={s.productMedia}>
                <ProductIcon category={card.itemCategory} />
              </span>
            )
          )}
        </span>
        <span className={s.rowMain}>
          <span className={s.cardT}>{title}</span>
          <span className={s.cardSpec}>{[spec, card.reference].filter(Boolean).join(' · ')}</span>
          <span className={s.where}>
            {[
              card.status === RESERVED_STATUS ? listingStatusLabel(RESERVED_STATUS) : null,
              card.state ? listingStateLabels[card.state] : null,
              where,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <Price card={card} showPrices={showPrices} />
      </Link>
    )
  }

  return (
    <Link href={href} className={`${s.card} ${sold ? s.cardSold : ''}`}>
      <span className={s.cardMedia}>
        {card.photoUrl ? (
          <Image src={card.photoUrl} alt={title} fill sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 300px" />
        ) : card.type === 'item' ? (
          <span className={s.productMedia}>
            <ProductIcon category={card.itemCategory} />
          </span>
        ) : (
          <span className={s.cardEmpty}>{shopCopy.card.photoMissing}</span>
        )}
        <Badge card={card} sold={sold} />
      </span>
      <span className={s.cardBody}>
        <span className={s.cardT}>{title}</span>
        <span className={s.cardSpec}>{spec}</span>
        <span className={s.cardFoot}>
          <Price card={card} showPrices={showPrices} />
          {where && (
            <span className={s.where}>
              {!sold && <Icon name="pin" small />}
              {where}
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}

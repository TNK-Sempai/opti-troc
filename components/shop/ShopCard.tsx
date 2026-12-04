import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { euros } from '@/lib/format'
import { listingCopy, NEW_STATES } from '@/lib/copy/listing'
import { RESERVED_STATUS } from '@/lib/copy/listing-statuses'
import type { HomeListingCard } from '@/components/homepage/home-data'
import { Icon } from './ShopIcons'
import { ProductIcon } from './ProductIcon'
import { ITEM_CATEGORIES, isItemCategory } from '@/lib/product-categories'
import { cardSpecIn, cardTitleIn, placeIn, soldWhenIn, useCardText, type CardText } from './card-text'
import { listingHref } from './return-link'
import s from './shop.module.css'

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

/**
 * Titre en français, pour les appelants hors des pages traduites (API,
 * espace membre, en attente d'extraction). Les pages utilisent cardTitleIn.
 */
export function cardTitle(card: HomeListingCard) {
  if (card.type === 'item') return card.itemTitle || listingCopy.untitled
  if (card.type === 'lot') return listingCopy.lotTitle(card.brand)
  return [card.brand, card.model].filter(Boolean).join(' ') || listingCopy.untitled
}

function Badge({ card, sold, x }: { card: HomeListingCard; sold: boolean; x: CardText }) {
  if (sold) return <span className={`${s.badge} ${s.badgeSold}`}>{x.priceNote}</span>
  if (card.status === RESERVED_STATUS) {
    return <span className={`${s.badge} ${s.badgeGold}`}>{x.L.statusLabel(RESERVED_STATUS)}</span>
  }
  if (card.type === 'item') {
    const state = x.L.itemState(card.itemCategory, card.state)
    if (!state) return null
    const first = isItemCategory(card.itemCategory) && ITEM_CATEGORIES[card.itemCategory].states[0]?.value === state.value
    return <span className={`${s.badge} ${first ? s.badgeOk : ''}`}>{state.label}</span>
  }
  if (card.type === 'lot') {
    return <span className={s.badge}>{card.lotPieces > 0 ? `${x.lotBadge} · ${card.lotPieces}` : x.lotBadge}</span>
  }
  if (!card.state || !x.stateLabels[card.state]) return null
  return (
    <span className={`${s.badge} ${NEW_STATES.includes(card.state) ? s.badgeOk : ''}`}>
      {x.stateLabels[card.state]}
    </span>
  )
}

function Price({ card, showPrices, x }: { card: HomeListingCard; showPrices: boolean; x: CardText }) {
  if (showPrices && card.price != null) return <span className={s.price}>{euros(Number(card.price), x.locale)}</span>
  return <span className={s.priceHidden}>{x.priceHidden}</span>
}

export function ShopCard({ card, showPrices, sold = false, variant = 'grid', from = null }: ShopCardProps) {
  const x = useCardText()
  const title = cardTitleIn(card, x)
  const spec = cardSpecIn(card, x)
  const where = sold ? soldWhenIn(card, x) : placeIn(card, x)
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
              card.status === RESERVED_STATUS ? x.L.statusLabel(RESERVED_STATUS) : null,
              card.state ? x.stateLabels[card.state] : null,
              where,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </span>
        <Price card={card} showPrices={showPrices} x={x} />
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
          <span className={s.cardEmpty}>{x.photoMissing}</span>
        )}
        <Badge card={card} sold={sold} x={x} />
      </span>
      <span className={s.cardBody}>
        <span className={s.cardT}>{title}</span>
        <span className={s.cardSpec}>{spec}</span>
        <span className={s.cardFoot}>
          <Price card={card} showPrices={showPrices} x={x} />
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

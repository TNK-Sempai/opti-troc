import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { countryLabels, euros, homeListings } from '@/lib/copy/home'
import { listingStateLabels } from '@/lib/copy/listing'
import { RESERVED_STATUS, listingStatusLabel } from '@/lib/copy/listing-statuses'
import type { HomeListingCard } from './home-data'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'
import shop from '@/components/shop/shop.module.css'
import { ProductIcon } from '@/components/shop/ProductIcon'
import { itemState } from '@/lib/product-categories'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

interface HomeListingRailProps {
  title: string
  cards: HomeListingCard[]
  /** Prix visibles seulement pour les membres validés (même règle que /shop). */
  showPrices: boolean
  /** Ventes récentes : badge Vendue, prix grisé ; la fiche reste accessible par son lien. */
  sold?: boolean
  link?: { href: string; label: string }
}

function cardTitle(card: HomeListingCard) {
  if (card.type === 'item') return card.itemTitle ?? ''
  if (card.type === 'lot') return homeListings.lotTitle(card.brand)
  return [card.brand, card.model].filter(Boolean).join(' ')
}

function cardSpec(card: HomeListingCard) {
  if (card.type === 'item') return card.itemSpec
  if (card.type === 'lot') {
    return card.lotRefs > 0 ? homeListings.lotSpec(card.lotPieces, card.lotRefs) : null
  }
  return card.calibre
}

function cardBadge(card: HomeListingCard, sold: boolean) {
  if (sold) return homeListings.soldBadge
  if (card.status === RESERVED_STATUS) return listingStatusLabel(RESERVED_STATUS)
  if (card.type === 'item') return itemState(card.itemCategory, card.state)?.label ?? null
  if (card.type === 'lot') {
    return card.lotPieces > 0 ? `${homeListings.lotBadge} · ${card.lotPieces}` : homeListings.lotBadge
  }
  return card.state ? listingStateLabels[card.state] ?? null : null
}

function CardBody({ card, showPrices, sold }: { card: HomeListingCard; showPrices: boolean; sold: boolean }) {
  const locale = useLocale() as AppLocale
  const title = cardTitle(card)
  const spec = cardSpec(card)
  const badge = cardBadge(card, sold)
  const where = card.city || (card.country ? countryLabels[card.country] ?? card.country : '')

  return (
    <>
      <span className={s.pcMedia}>
        {card.photoUrl ? (
          <Image src={card.photoUrl} alt={title} fill sizes="(max-width: 700px) 76vw, 300px" />
        ) : card.type === 'item' ? (
          <span className={shop.productMedia}>
            <ProductIcon category={card.itemCategory} />
          </span>
        ) : (
          <span className={s.pcEmpty}>{homeListings.photoMissing}</span>
        )}
        {badge && (
          <span className={`${s.tag} ${sold ? s.tagSold : ''} ${!sold && card.status === RESERVED_STATUS ? s.tagReserved : ''}`}>
            {badge}
          </span>
        )}
      </span>
      <span>
        <span className={s.pcT}>{title}</span>
        <span className={`${s.pcS} ${s.pcSpec}`}>{spec}</span>
      </span>
      <span className={s.pcFoot}>
        {showPrices && card.price != null ? (
          <span className={s.pcP}>{euros(Number(card.price), locale)}</span>
        ) : (
          <span className={s.pcHidden}>{homeListings.priceHidden}</span>
        )}
        {where && <span className={s.hint}>{where}</span>}
      </span>
    </>
  )
}

export function HomeListingRail({ title, cards, showPrices, sold = false, link }: HomeListingRailProps) {
  if (cards.length === 0) return null

  return (
    <section className={`${s.bgW} ${s.sec} ${s.railSec} ${sold ? s.railSecNext : ''}`}>
      <div className={s.wl}>
        <div className={s.railHead}>
          <h2 className={`${s.disp} ${s.dM} ${s.rv}`}>{title}</h2>
          {link && (
            <Link href={link.href} className={`${s.tl} ${s.rv}`}>
              {link.label}
              <ChevronIcon />
            </Link>
          )}
        </div>
        <ul className={s.rail}>
          {cards.map((card) => (
            <li key={card.id} className={`${s.railItem} ${s.rv}`}>
              <Link href={`/listing/${card.id}`} className={`${s.pc} ${sold ? s.pcSold : ''}`}>
                <CardBody card={card} showPrices={showPrices} sold={sold} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

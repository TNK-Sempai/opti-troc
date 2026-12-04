import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { euros } from '@/lib/format'
import { RESERVED_STATUS } from '@/lib/copy/listing-statuses'
import { useCopy } from '@/i18n/use-copy'
import { useLabels, type Labels } from '@/lib/i18n/labels'
import type { Messages } from '@/i18n/messages'
import type { HomeListingCard } from './home-data'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'
import shop from '@/components/shop/shop.module.css'
import { ProductIcon } from '@/components/shop/ProductIcon'
import { useLocale, useTranslations } from 'next-intl'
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

/** Textes et libellés de la langue de la page, passés aux aides ci-dessous. */
interface CardText {
  homeListings: Messages['home']['homeListings']
  stateLabels: Record<string, string>
  t: (key: 'homeListings.lotTitle' | 'homeListings.lotSpec', values: Record<string, string | number>) => string
  L: Labels
}

function cardTitle(card: HomeListingCard, x: CardText) {
  if (card.type === 'item') return card.itemTitle ?? ''
  if (card.type === 'lot') return x.t('homeListings.lotTitle', { hasBrand: card.brand ? 'yes' : 'no', brand: card.brand ?? '' })
  return [card.brand, card.model].filter(Boolean).join(' ')
}

function cardSpec(card: HomeListingCard, x: CardText) {
  if (card.type === 'item') return card.itemSpec
  if (card.type === 'lot') {
    return card.lotRefs > 0 ? x.t('homeListings.lotSpec', { pieces: card.lotPieces, refs: card.lotRefs }) : null
  }
  return card.calibre
}

function cardBadge(card: HomeListingCard, sold: boolean, x: CardText) {
  if (sold) return x.homeListings.soldBadge
  if (card.status === RESERVED_STATUS) return x.L.statusLabel(RESERVED_STATUS)
  if (card.type === 'item') return x.L.itemState(card.itemCategory, card.state)?.label ?? null
  if (card.type === 'lot') {
    return card.lotPieces > 0 ? `${x.homeListings.lotBadge} · ${card.lotPieces}` : x.homeListings.lotBadge
  }
  return card.state ? x.stateLabels[card.state] ?? null : null
}

function CardBody({ card, showPrices, sold }: { card: HomeListingCard; showPrices: boolean; sold: boolean }) {
  const locale = useLocale() as AppLocale
  const { homeListings, countryLabels } = useCopy('home')
  const { listingStateLabels } = useCopy('listing')
  const t = useTranslations('home')
  const x: CardText = { homeListings, stateLabels: listingStateLabels, t: t as unknown as CardText['t'], L: useLabels() }
  const title = cardTitle(card, x)
  const spec = cardSpec(card, x)
  const badge = cardBadge(card, sold, x)
  const where = card.city || (card.country ? (countryLabels as Record<string, string>)[card.country] ?? card.country : '')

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

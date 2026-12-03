/**
 * Éléments sans état de l'espace membre : icônes, vignette d'annonce, badge
 * de statut. Utilisables côté serveur comme côté client.
 */
import Image from 'next/image'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { ProductIcon } from '@/components/shop/ProductIcon'
import type { HomeListingCard } from '@/components/homepage/home-data'
import { shopCopy } from '@/lib/copy/shop'
import { listingStatusLabel, listingStatusOf, type ListingStatusTone } from '@/lib/copy/listing-statuses'
import shop from '@/components/shop/shop.module.css'
import e from './espace.module.css'

const PATHS = {
  plus: 'M12 5v14M5 12h14',
  layers: 'm12 3 9 5-9 5-9-5zM3 13l9 5 9-5',
  message: 'M4 5h16v11H9l-5 4z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  chevronRight: 'm9 6 6 6-6 6',
  chevronLeft: 'm15 6-6 6 6 6',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
  building: 'M4 21V5h10v16M14 9h6v12M8 9h2M8 13h2M8 17h2',
  shop: 'M3 9l2-5h14l2 5M4 9v11h16V9M9 20v-6h6v6',
  card: 'M3 6h18v13H3zM3 10h18',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  close: 'M6 6l12 12M18 6 6 18',
  pause: 'M8 5v14M16 5v14',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  alert: 'M12 8v5M12 16.5v.5M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z',
} as const

export type EspaceIconName = keyof typeof PATHS

export function EspaceIcon({ name, small = false }: { name: EspaceIconName; small?: boolean }) {
  const className = `${shop.icon} ${small ? shop.iconS : ''}`
  if (name === 'more') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="5" cy="12" r="1.2" />
        <circle cx="12" cy="12" r="1.2" />
        <circle cx="19" cy="12" r="1.2" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Photo principale, sinon le dessin de monture, ou le pictogramme d'un produit. */
export function ListingThumb({
  photoUrl,
  dim = false,
  category = null,
  alt = '',
}: {
  photoUrl: string | null
  dim?: boolean
  /** Titre de l'annonce, pour le texte alternatif de la photo. */
  alt?: string
  /** Produit (bloc 13) : catégorie, pour le pictogramme sans photo. */
  category?: string | null
}) {
  return (
    <span className={`${e.thumb} ${dim ? e.thumbDim : ''}`}>
      {photoUrl ? (
        <Image src={photoUrl} alt={alt} fill sizes="88px" />
      ) : category ? (
        <span className={shop.productMedia}>
          <ProductIcon category={category} />
        </span>
      ) : (
        <FrameDrawing />
      )}
    </span>
  )
}

const TONE_CLASS: Record<ListingStatusTone, string> = {
  ok: shop.badgeOk,
  gold: e.badgeGold,
  dark: shop.badgeSold,
  neutral: '',
}

export function ListingStatusBadge({ status }: { status: string }) {
  const tone = listingStatusOf(status)?.tone ?? 'neutral'
  return <span className={`${shop.badge} ${TONE_CLASS[tone]}`}>{listingStatusLabel(status)}</span>
}

/** Initiales d'un nom (deux premiers mots). */
export function initialsOf(name: string | null | undefined): string {
  const words = (name ?? '').split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean)
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
}

/** Calibre d'une monture, ou pièces et références d'un lot. */
export function listingSpec(card: HomeListingCard): string | null {
  if (card.type === 'item') return card.itemSpec
  if (card.type === 'lot') return card.lotRefs > 0 ? shopCopy.card.lotSpec(card.lotPieces, card.lotRefs) : null
  return card.calibre
}

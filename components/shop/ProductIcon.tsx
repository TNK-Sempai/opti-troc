/** Pictogramme d'une catégorie de l'offre (maquette VendreProduit). Décoratif. */
import { OFFER_ICONS, type OfferCategoryKey } from '@/lib/product-categories'

export function ProductIcon({ category, className }: { category: string | null | undefined; className?: string }) {
  const path = OFFER_ICONS[(category ?? '') as OfferCategoryKey]
  if (!path) return null
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

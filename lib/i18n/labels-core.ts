/**
 * Libellés traduits (logique pure, sans next-intl) : voir lib/i18n/labels.ts.
 * Séparé pour être testé hors de Next.js.
 */
import type { Messages } from '@/i18n/messages'
import { formatExpiry, isItemCategory, type ItemSpecInput } from '@/lib/product-categories'
import { isProductWanted, type WantedLike } from '@/lib/copy/produits'

type ProductCopy = Messages['product-categories']
type StatusCopy = Messages['listing-statuses']
export type Translate = (key: 'itemSpec.quantity' | 'itemSpec.expiry', values: Record<string, string | number>) => string

export interface Labels {
  /** Libellé d'un statut d'annonce ; « Inactif » si inconnu. */
  statusLabel: (key: string | null | undefined) => string
  /** État d'un produit (libellé et définition), ou null. */
  itemState: (category: string | null | undefined, state: string | null | undefined) => { value: string; label: string; definition: string } | null
  /** Type de produit, ou null. */
  itemTypeLabel: (category: string | null | undefined, type: string | null | undefined) => string | null
  /** Catégorie de l'offre au pluriel (pastilles de /shop), ou null. */
  offerCategoryLabel: (key: string | null | undefined) => string | null
  /** Ligne d'information d'une carte produit : marque, quantité, péremption si entretien. */
  itemSpecLine: (item: ItemSpecInput) => string | null
  /** Titre d'une recherche : titre du produit, sinon marque et modèle. */
  wantedTitle: (w: WantedLike) => string
  /** Ligne « Accessoires · Étuis · Marque » d'une recherche de produit, sinon null. */
  wantedProductLine: (w: WantedLike) => string | null
}

export function makeLabels(pc: ProductCopy, ls: StatusCopy, t: Translate): Labels {
  const categories = pc.ITEM_CATEGORIES as Record<string, ProductCopy['ITEM_CATEGORIES'][keyof ProductCopy['ITEM_CATEGORIES']]>
  const itemTypeLabel: Labels['itemTypeLabel'] = (category, type) => {
    if (!isItemCategory(category) || !type) return null
    return categories[category].types.find((x) => x.value === type)?.label ?? null
  }
  const offerCategoryLabel: Labels['offerCategoryLabel'] = (key) => pc.OFFER_CATEGORIES.find((c) => c.key === key)?.pill ?? null
  return {
    statusLabel: (key) => ls.LISTING_STATUSES.find((s) => s.key === key)?.label ?? ls.INACTIVE_LABEL,
    itemState: (category, state) => {
      if (!isItemCategory(category) || !state) return null
      return categories[category].states.find((s) => s.value === state) ?? null
    },
    itemTypeLabel,
    offerCategoryLabel,
    wantedTitle: (w) => {
      if (isProductWanted(w)) return w.title?.trim() || offerCategoryLabel(w.category) || ''
      return [w.brand, w.model].filter(Boolean).join(' ')
    },
    wantedProductLine: (w) => {
      if (!isProductWanted(w)) return null
      return [offerCategoryLabel(w.category), itemTypeLabel(w.category, w.item_type), w.brand?.trim() || null]
        .filter(Boolean)
        .join(' · ')
    },
    itemSpecLine: (item) => {
      const parts: (string | null | undefined)[] = []
      const brand = item.brand?.trim() || null
      parts.push(brand ?? itemTypeLabel(item.category, item.item_type))
      if (item.category === 'materiel') parts.push(item.model?.trim(), item.year ? String(item.year) : null)
      if (item.category === 'entretien') parts.push(item.capacity?.trim())
      if (item.quantity && item.quantity > 1) parts.push(t('itemSpec.quantity', { count: String(item.quantity) }))
      if (item.category === 'entretien') {
        const expiry = formatExpiry(item.expiry_date)
        if (expiry) parts.push(t('itemSpec.expiry', { date: expiry }))
      }
      const line = parts.filter(Boolean).join(' · ')
      return line || null
    },
  }
}


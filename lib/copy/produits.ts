/**
 * Textes des produits (bloc 13) : formulaire, fiche, recherches.
 * Maquettes : design-ref/produits (VendreProduit, AnnonceProduit, Marketplace).
 *
 * Ce qui dépend de la catégorie (types, états, champs, exemples) est dans
 * lib/product-categories.ts, pas ici.
 */

import { itemTypeLabel, offerCategoryLabel } from '@/lib/product-categories'

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)

/** Ligne commune à toutes les fiches (montures et lots compris). */
export const SHIPPING_LINE = 'Envoi possible par transporteur, frais à convenir'

export const deliveryCopy = {
  handDelivery: 'Remise en main propre',
  handDeliveryHint: 'Votre ville sera affichée.',
  shipping: 'Envoi possible',
  shippingHint: 'Par transporteur, frais à convenir.',
  required: 'Cochez au moins une option : remise en main propre ou envoi.',
}

export const productFormCopy = {
  pickTitle: 'Que vendez-vous ?',
  pickLabel: 'Catégorie de l’annonce',
  type: 'Type',
  title: "Titre de l'annonce",
  optional: 'facultatif',
  compatibility: 'Compatibilité',
  compatibilityPlaceholder: 'Ex. charnières flex Silhouette, vis 1,4 mm',
  stateTitle: 'État',
  stateHint: 'La même définition pour tous les vendeurs.',
  expiry: 'Date de péremption',
  expiryHint: "Affichée sur l'annonce.",
  expiryPlaceholder: 'MM/AAAA',
  lastService: 'Dernier entretien',
  lastServicePlaceholder: 'Ex. Révisé en mars 2026',
  photosTitle: 'Photos',
  priceTitle: 'Prix, quantité et remise',
  price: 'Prix',
  quantity: 'Quantité',
  priceHintOne: 'Prix pour une unité.',
  priceHintMany: "Prix pour l'ensemble de la quantité.",
  description: 'Description',
  descriptionPlaceholder: "Décrivez le produit, son état, ce qui est inclus...",
  draftHint: 'Brouillon : type, titre, état, quantité et prix suffisent (et la péremption pour l’entretien).',
  previewUntitled: 'Votre produit',
  ready: {
    type: 'Type choisi',
    title: 'Titre de 3 caractères ou plus',
    fields: 'Champs obligatoires remplis',
    state: 'État choisi',
    photo: 'Au moins 1 photo',
    price: 'Prix indiqué',
    description: 'Description de 20 caractères ou plus',
    delivery: 'Remise ou envoi indiqué',
  },
  errors: {
    category: 'Catégorie inconnue.',
    type: 'Choisissez un type.',
    title: 'Le titre doit compter entre 3 et 120 caractères.',
    required: (label: string) => `Indiquez : ${label.toLowerCase()}.`,
    state: 'Choisissez un état.',
    expiry: 'Indiquez la date de péremption au format MM/AAAA.',
    year: 'Année entre 1950 et 2100.',
    quantity: 'Indiquez une quantité d’au moins 1.',
    price: 'Indiquez un prix supérieur à 0.',
    description: 'La description doit compter entre 20 et 2000 caractères.',
    photos: 'Ajoutez entre 1 et 5 photos.',
    tooLong: 'Valeur trop longue.',
  },
}

export const productPageCopy = {
  specs: {
    categoryType: 'Catégorie · type',
    brandModel: 'Marque · modèle',
    reference: 'Référence',
    year: 'Année',
    color: 'Couleur',
    capacity: 'Contenance',
    dimensions: 'Dimensions',
    compatibility: 'Compatibilité',
    state: 'État',
    lastService: 'Dernier entretien',
    expiry: 'Péremption',
    quantity: 'Quantité',
    delivery: 'Remise',
    deliveryHand: (city: string | null) => (city ? `Main propre à ${city}` : 'Main propre'),
    deliveryShipping: 'Envoi possible',
  },
  stateWithDefinition: (label: string, definition: string) => `${label} : ${definition}`,
  sold: {
    banner: (date: string) => `Ce produit a été vendu le ${date}.`,
    bannerNoDate: 'Ce produit a été vendu.',
    bannerText: 'L’annonce reste visible pour mémoire. Des produits proches sont disponibles plus bas.',
    bannerCta: 'Voir des produits proches',
    searchCta: 'Publier une recherche pour ce produit',
  },
  similarTitle: 'Produits proches',
}

export const productWantedCopy = {
  category: 'Catégorie',
  type: 'Type',
  typeAny: 'Tous les types',
  title: 'Ce que vous cherchez',
  titlePlaceholder: 'Ex. Étuis rigides noirs, lot de 50',
  brand: 'Marque',
  optional: 'facultatif',
  errors: {
    title: 'Décrivez votre recherche en 3 caractères ou plus.',
    type: 'Type inconnu pour cette catégorie.',
  },
  pieces: (n: number) => `${n} ${plural(n, 'pièce', 'pièces')}`,
}

/** Recherche à afficher : monture (marque et modèle) ou produit (titre, catégorie, type). */
export interface WantedLike {
  category?: string | null
  item_type?: string | null
  title?: string | null
  brand?: string | null
  model?: string | null
}

export function isProductWanted(w: WantedLike): boolean {
  return !!w.category && w.category !== 'monture' && w.category !== 'lot'
}

/** Titre d'une recherche : titre du produit, sinon marque et modèle. */
export function wantedTitle(w: WantedLike): string {
  if (isProductWanted(w)) return w.title?.trim() || offerCategoryLabel(w.category) || ''
  return [w.brand, w.model].filter(Boolean).join(' ')
}

/** Ligne « Accessoires · Étuis · Marque » d'une recherche de produit, sinon null. */
export function wantedProductLine(w: WantedLike): string | null {
  if (!isProductWanted(w)) return null
  return [offerCategoryLabel(w.category), itemTypeLabel(w.category, w.item_type), w.brand?.trim() || null]
    .filter(Boolean)
    .join(' · ')
}

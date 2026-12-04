/**
 * Textes de la fiche annonce, et libellés d'annonce partagés
 * (liste /shop, accueil, fiche). Français, accents corrects.
 */
import { formatDate } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

/** État d'une monture (valeurs de unit_listings.state et lot_items.state). */
export const listingStateLabels: Record<string, string> = {
  neuf_etiquette: 'Neuf, étiqueté',
  neuf_sans_etiquette: 'Neuf, sans étiquette',
  tres_bon: 'Très bon état',
  bon: 'Bon état',
}

/** États mis en avant (pastille verte). */
export const NEW_STATES = ['neuf_etiquette', 'neuf_sans_etiquette']

export const listingGenderLabels: Record<string, string> = {
  homme: 'Homme',
  femme: 'Femme',
  mixte: 'Mixte',
  enfant: 'Enfant',
}

export const listingCategoryLabels: Record<string, string> = {
  vue: 'Vue',
  solaires: 'Solaires',
  sport: 'Sport',
}

export const listingTypeLabels: Record<string, string> = {
  unit: 'Unité',
  lot: 'Lot',
  item: 'Produit',
}

/** "50 □ 19 · 145", ou ce qui est renseigné. */
export function formatCalibre(
  lens?: string | number | null,
  bridge?: string | number | null,
  temple?: string | number | null
): string | null {
  if (!lens) return null
  let text = bridge ? `${lens} □ ${bridge}` : String(lens)
  if (temple) text += ` · ${temple}`
  return text
}

/** "4 décembre 2026" (français par défaut). */
export function formatLongDate(value: string, locale?: AppLocale): string {
  return formatDate(value, { day: 'numeric', month: 'long', year: 'numeric' }, locale)
}

/** "4 déc. 2026" (français par défaut). */
export function formatShortDate(value: string, locale?: AppLocale): string {
  return formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' }, locale)
}

/** "décembre 2026" (français par défaut). */
export function formatMonthYear(value: string, locale?: AppLocale): string {
  return formatDate(value, { month: 'long', year: 'numeric' }, locale)
}

export const listingCopy = {
  back: { href: '/shop', label: 'Retour aux résultats' },
  breadcrumbLabel: 'Fil d’Ariane',
  metaTitle: (title: string) => `${title}`,
  lotTitle: (brand: string | null) => (brand ? `Lot ${brand}` : 'Lot de montures'),
  untitled: 'Annonce',

  sold: {
    banner: (date: string) => `Cette monture a été vendue le ${date}.`,
    bannerNoDate: 'Cette monture a été vendue.',
    bannerText: 'L’annonce reste visible pour mémoire. Des montures proches sont disponibles plus bas.',
    bannerCta: 'Voir des montures proches',
    priceNote: 'Vendue',
    searchCta: { href: '/dashboard/wanted-items', label: 'Publier une recherche pour ce modèle' },
  },

  reserved: {
    contactUnavailable: 'Réservée, contact indisponible',
    note: 'Le vendeur a réservé cette annonce pour un confrère.',
  },

  /** Refus de la route de création de conversation (affiché par ContactSellerButton). */
  contactRefused: {
    reserved: "Cette annonce est réservée : le vendeur ne prend plus de nouveau contact.",
    unavailable: "Cette annonce n'est plus disponible : impossible de contacter le vendeur.",
  },

  owner: {
    title: 'Votre annonce',
    status: (label: string) => `Statut : ${label}`,
    manage: { href: '/dashboard/listings', label: 'Gérer mes annonces' },
  },

  gallery: {
    label: 'Photos de l’annonce',
    thumb: (index: number, total: number) => `Afficher la photo ${index} sur ${total}`,
    counter: (index: number, total: number) => `${index} / ${total}`,
    photoAlt: (title: string, index: number) => `${title}, photo ${index}`,
    empty: 'Pas encore de photo',
  },

  ref: 'Réf.',
  priceNote: 'Prix fixé par le vendeur',
  priceHidden: {
    title: 'Prix masqué',
    validatedNoPlan: 'Abonnement requis',
    notValidated: 'Compte validé requis',
  },
  handDelivery: (city: string) => `Remise en main propre possible à ${city}`,

  contact: {
    own: 'Votre annonce',
    locked: 'Contacter le vendeur',
    planTitle: 'Abonnement requis',
    planText: 'Votre compte est validé. Choisissez une formule pour voir les prix et contacter le vendeur.',
    planCta: { href: '/inscription/plans', label: 'Choisir ma formule' },
    pendingTitle: 'Compte en attente de validation',
    pendingText:
      'Votre compte est en cours de validation par un administrateur. Vous pourrez voir les prix et contacter les vendeurs une fois validé.',
    notValidatedTitle: 'Compte non validé',
    notValidatedText: 'Votre compte doit être validé pour voir les prix et contacter les vendeurs.',
    login: { href: '/login', label: 'Connectez-vous pour contacter' },
    registerBefore: 'Ou ',
    register: { href: '/register', label: 'créez un compte' },
    registerAfter: ' pour accéder aux prix.',
    sellerFallback: 'le vendeur',
    cta: 'Contacter le vendeur',
  },

  seller: {
    verified: 'Entreprise vérifiée',
    memberSince: (monthYear: string) => `Membre depuis ${monthYear}`,
    fallbackName: 'Vendeur professionnel',
  },
  publishedOn: (date: string) => `Publiée le ${date}`,

  specsTitle: 'Fiche technique',
  specs: {
    brandModel: 'Marque · modèle',
    refColor: 'Référence · coloris',
    calibre: 'Calibre',
    calibreUnit: ' mm',
    material: 'Matière',
    categoryGender: 'Catégorie · genre',
    state: 'État',
    type: 'Type',
    content: 'Contenu',
    partial: 'Vente partielle',
    partialYes: 'Possible',
    partialNo: 'Lot complet uniquement',
  },
  lotItemsTitle: 'Contenu du lot',
  lotItemQty: (quantity: number) => `× ${quantity}`,
  descriptionTitle: 'Description du vendeur',

  similarTitle: 'Montures proches',
  similarAll: 'Tout voir',
} as const

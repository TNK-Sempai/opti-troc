/**
 * Statuts d'annonce : seul endroit à modifier.
 *
 * Le tableau Mes annonces, ses filtres, l'aperçu, les actions du vendeur et
 * les listes publiques lisent ce fichier. Pour ajouter un statut, ajouter une
 * entrée ici une fois que la base l'accepte : son filtre, son compteur et son
 * badge apparaissent d'eux-mêmes.
 *
 * Base (migration 20261202120000_listing_statuses.sql) : active, paused,
 * reserved, sold, draft, suspended, banned, archived. suspended, banned et
 * archived sont posés par l'admin : sans entrée ici, ils s'affichent avec le
 * libellé de repli (INACTIVE_LABEL). draft : brouillon du vendeur, jamais
 * public, repris par la page de modification.
 */

export type ListingStatusTone = 'ok' | 'gold' | 'dark' | 'neutral'

export interface ListingStatusConfig {
  /** Valeur de la colonne listings.status. */
  key: string
  /** Libellé du badge. */
  label: string
  /** Libellé du filtre (pluriel). */
  filterLabel: string
  /** Couleur du badge. */
  tone: ListingStatusTone
  /** Vignette grisée dans les listes du vendeur. */
  dim: boolean
  /** Ordre d'affichage des filtres. */
  order: number
  /** Présent dans la barre de filtres. */
  filter: boolean
}

export const LISTING_STATUSES: readonly ListingStatusConfig[] = [
  { key: 'active', label: 'En ligne', filterLabel: 'En ligne', tone: 'ok', dim: false, order: 1, filter: true },
  { key: 'reserved', label: 'Réservée', filterLabel: 'Réservées', tone: 'gold', dim: false, order: 2, filter: true },
  { key: 'paused', label: 'En pause', filterLabel: 'En pause', tone: 'neutral', dim: false, order: 3, filter: true },
  { key: 'sold', label: 'Vendue', filterLabel: 'Vendues', tone: 'neutral', dim: true, order: 4, filter: true },
  { key: 'draft', label: 'Brouillon', filterLabel: 'Brouillons', tone: 'neutral', dim: false, order: 5, filter: true },
]

/** Statut connu de la base mais sans entrée ci-dessus (texte déjà utilisé par la fiche). */
export const INACTIVE_LABEL = 'Inactif'

/** Filtre « Toutes ». */
export const ALL_FILTER_LABEL = 'Toutes'

/** Statut « en ligne » : alertes de recherche, ancienneté, onglet de l'aperçu. */
export const ONLINE_STATUS = 'active'
/** Statut « vendue » : onglet de l'aperçu, ligne Vendues récemment. */
export const SOLD_STATUS = 'sold'
/** Statut « brouillon » : action Reprendre, publication depuis la modification. */
export const DRAFT_STATUS = 'draft'
/** Reprendre un brouillon : ouvre la page de modification. */
export const RESUME_DRAFT = {
  label: 'Reprendre',
  href: (id: string) => `/dashboard/listings/${id}/edit`,
}
/** Statut « réservée » : badge public, contact indisponible. */
export const RESERVED_STATUS = 'reserved'

/** Listes publiques (/shop, accueil, compteurs de seuil). */
export const PUBLIC_LIST_STATUSES = ['active', 'reserved'] as const
/** Fiche publique accessible par son lien. */
export const PUBLIC_PAGE_STATUSES = ['active', 'reserved', 'sold'] as const

/** Une annonce vendue peut être remise en vente pendant ce délai (erreur de manipulation). */
export const SOLD_RELIST_HOURS = 48

export type ListingStatusAction = 'pause' | 'reserve' | 'sell' | 'activate' | 'relist'

export const LISTING_STATUS_ACTIONS: Record<
  ListingStatusAction,
  { label: string; to: string; confirm?: string }
> = {
  pause: { label: 'Mettre en pause', to: 'paused' },
  reserve: { label: 'Marquer réservée', to: 'reserved' },
  sell: {
    label: 'Marquer vendue',
    to: 'sold',
    confirm:
      "Marquer cette annonce comme vendue ? Elle quitte les listes publiques, et vous pourrez la remettre en vente pendant 48 h en cas d'erreur.",
  },
  activate: { label: 'Remettre en ligne', to: 'active' },
  relist: { label: 'Remettre en vente', to: 'active' },
}

/** Actions permises au vendeur selon le statut actuel. */
export const LISTING_TRANSITIONS: Record<string, ListingStatusAction[]> = {
  active: ['pause', 'reserve', 'sell'],
  paused: ['activate', 'sell'],
  reserved: ['relist', 'sell'],
  sold: ['relist'],
}

/** Actions disponibles maintenant (la remise en vente d'une vendue est limitée à 48 h). */
export function availableStatusActions(
  status: string,
  soldAt: string | null | undefined,
  now = Date.now()
): ListingStatusAction[] {
  const actions = LISTING_TRANSITIONS[status] ?? []
  if (status !== SOLD_STATUS) return actions
  const soldTime = soldAt ? Date.parse(soldAt) : NaN
  const recent = Number.isFinite(soldTime) && now - soldTime < SOLD_RELIST_HOURS * 3_600_000
  return recent ? actions : []
}

export const statusActionMessages = {
  notAllowed: "Cette action n'est pas possible pour cette annonce.",
  notFound: 'Annonce introuvable.',
  error: "Le statut n'a pas pu être modifié. Réessayez.",
  menuLabel: 'Statut de l’annonce',
}

export function listingStatusOf(key: string | null | undefined): ListingStatusConfig | null {
  return LISTING_STATUSES.find((s) => s.key === key) ?? null
}

export function listingStatusLabel(key: string | null | undefined): string {
  return listingStatusOf(key)?.label ?? INACTIVE_LABEL
}

export function listingStatusFilters(): ListingStatusConfig[] {
  return LISTING_STATUSES.filter((s) => s.filter).sort((a, b) => a.order - b.order)
}

/** Valeur du paramètre ?status= acceptée seulement si elle a un filtre. */
export function parseListingStatusFilter(value: string | undefined): string | null {
  if (!value) return null
  return listingStatusFilters().some((s) => s.key === value) ? value : null
}

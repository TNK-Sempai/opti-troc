/**
 * Statuts d'annonce affichés dans l'espace membre : seul endroit à modifier.
 *
 * Le tableau Mes annonces, ses filtres et l'aperçu lisent cette liste. Pour
 * ajouter un statut (Vendue, Réservée, Brouillon...), il suffit d'ajouter une
 * entrée ici, une fois que la base l'accepte : son filtre, son compteur et son
 * badge apparaissent d'eux-mêmes.
 *
 * Aujourd'hui la base accepte active, paused, suspended, banned et archived.
 * Les trois derniers sont posés par l'admin : ils n'ont pas de filtre et
 * s'affichent avec le libellé de repli (INACTIVE_LABEL).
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
  /** Ordre d'affichage des filtres. */
  order: number
  /** Présent dans la barre de filtres. */
  filter: boolean
}

export const LISTING_STATUSES: readonly ListingStatusConfig[] = [
  { key: 'active', label: 'En ligne', filterLabel: 'En ligne', tone: 'ok', order: 1, filter: true },
  { key: 'paused', label: 'En pause', filterLabel: 'En pause', tone: 'neutral', order: 2, filter: true },
]

/** Statut connu de la base mais sans entrée ci-dessus (texte déjà utilisé par la fiche). */
export const INACTIVE_LABEL = 'Inactif'

/** Filtre « Toutes ». */
export const ALL_FILTER_LABEL = 'Toutes'

/** Statut « en ligne » : utilisé par l'aperçu (onglet et ancienneté). */
export const ONLINE_STATUS = 'active'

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

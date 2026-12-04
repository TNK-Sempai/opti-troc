/**
 * Accueil : les textes sont dans messages/<langue>.json (espace de noms
 * « home »), lus par components/homepage/ avec getCopy, useCopy et
 * useTranslations.
 *
 * Reste ici, jusqu'à la session 2 de l'extraction (publication d'annonces) :
 * homeListings.lotBadge, lu par components/vendre/ListingSections.tsx.
 * scripts/i18n-export-copy.mjs le recopie dans messages/fr.json.
 */
export const homeListings = {
  lotBadge: 'Lot',
} as const

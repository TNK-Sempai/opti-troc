/**
 * Liste des annonces (/shop) : les textes sont dans messages/<langue>.json
 * (espace de noms « shop »).
 *
 * Reste ici, jusqu'à la session 2 de l'extraction (espace membre et
 * publication) : shopCopy.card.lotSpec, lu par EspaceParts, ListingSections
 * et la page de détail de l'espace membre. Les pages traduites utilisent le
 * message ICU shop.shopCopy.card.lotSpec.
 */
export const shopCopy = {
  card: {
    lotSpec: (pieces: number, refs: number) =>
      `${pieces} ${pieces > 1 ? 'pièces' : 'pièce'} · ${refs} réf.`,
  },
} as const

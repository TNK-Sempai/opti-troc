/**
 * Recherche de /shop : découpage en mots et filtres PostgREST échappés.
 * Module pur (aucune dépendance), testable seul.
 *
 * Règle : chaque mot doit être trouvé dans la marque, le modèle OU la
 * référence d'une monture (ET entre les mots, OU entre les colonnes).
 * Pour un lot, chaque mot doit être trouvé dans sa description.
 */

export const MAX_SEARCH_WORDS = 6
const MAX_SEARCH_LENGTH = 120
const UNIT_COLUMNS = ['brand', 'model', 'reference'] as const

/** Mots de la saisie : séparés par les espaces, points, tirets, barres obliques et virgules. */
export function splitSearchWords(input: string | null | undefined): string[] {
  if (!input) return []
  return input
    .slice(0, MAX_SEARCH_LENGTH)
    .split(/[\s.\-/,]+/)
    .filter(Boolean)
    .slice(0, MAX_SEARCH_WORDS)
}

/** Motif ILIKE "contient", avec % _ et \ pris au pied de la lettre. */
export function containsPattern(word: string): string {
  return `%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
}

/**
 * Valeur entre guillemets pour les opérateurs logiques PostgREST : les
 * virgules et parenthèses n'y ont plus de sens ; " et \ sont échappés.
 */
function quoteValue(value: string): string {
  return `"${value.replace(/["\\]/g, (c) => `\\${c}`)}"`
}

/**
 * Filtre logique pour la table unit_listings :
 * and(or(brand.ilike."%w1%",model.ilike."%w1%",reference.ilike."%w1%"),or(...w2...))
 * À passer à .or(..., { referencedTable: 'unit_listings' }) (un seul terme).
 */
export function unitSearchFilter(words: string[]): string | null {
  if (words.length === 0) return null
  const groups = words.map((word) => {
    const value = quoteValue(containsPattern(word))
    return `or(${UNIT_COLUMNS.map((col) => `${col}.ilike.${value}`).join(',')})`
  })
  return `and(${groups.join(',')})`
}

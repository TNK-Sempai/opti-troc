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

const ITEM_COLUMNS = ['title', 'brand', 'model'] as const

/**
 * Filtre logique pour la table item_listings (bloc 13) : chaque mot doit être
 * trouvé dans le titre, la marque ou le modèle, ou correspondre au type
 * (libellé du type, sans accents : « etuis » trouve les étuis).
 * `typeValues` renvoie les identifiants de type dont le libellé contient le mot.
 */
export function itemSearchFilter(words: string[], typeValues: (word: string) => string[]): string | null {
  if (words.length === 0) return null
  const groups = words.map((word) => {
    const value = quoteValue(containsPattern(word))
    const columns = ITEM_COLUMNS.map((col) => `${col}.ilike.${value}`)
    const types = typeValues(word)
    if (types.length > 0) columns.push(`item_type.in.(${types.map(quoteValue).join(',')})`)
    return `or(${columns.join(',')})`
  })
  return `and(${groups.join(',')})`
}

/** Calibre verre reconnu dans la saisie : nombre de 2 chiffres entre ces bornes. */
const CALIBRE_MIN = 38
const CALIBRE_MAX = 62

/**
 * Sépare un calibre verre des autres mots : le premier nombre de 2 chiffres
 * entre 38 et 62 ("lindberg 52"). Il est cherché à 1 mm près ; les autres
 * mots restent cherchés comme du texte.
 */
export function extractLensCalibre(words: string[]): { lens: number | null; words: string[] } {
  const index = words.findIndex((word) => {
    if (!/^\d{2}$/.test(word)) return false
    const value = Number(word)
    return value >= CALIBRE_MIN && value <= CALIBRE_MAX
  })
  if (index === -1) return { lens: null, words }
  return { lens: Number(words[index]), words: words.filter((_, i) => i !== index) }
}

/**
 * Valeurs exactes de size_lens (texte en base) acceptées pour un calibre,
 * à 1 mm près : 52 donne ['51', '52', '53'].
 */
export function lensCalibreValues(lens: number): string[] {
  return [lens - 1, lens, lens + 1].map(String)
}

/**
 * Catégories de l'offre (bloc 13) : UN seul fichier pour tout ce qui est
 * propre à chaque catégorie (libellés, exemples, types, états et leurs
 * définitions, champs, champs obligatoires, pictogramme).
 *
 * Ajouter un type ou un état : une ligne dans `types` ou `states` de la
 * catégorie. La base n'impose que la forme de l'identifiant (minuscules,
 * chiffres, _), le serveur refuse toute valeur absente d'ici.
 *
 * Montures et lots de montures gardent leurs formulaires et leurs états
 * (lib/copy/vendre.ts, lib/copy/listing.ts) ; ils figurent ici pour les
 * tuiles « Que vendez-vous ? », les pastilles de /shop et les recherches.
 *
 * Pas de lentilles (décision du 3 décembre 2026).
 */

export type ItemCategoryKey = 'accessoire' | 'entretien' | 'piece' | 'materiel'
export type OfferCategoryKey = 'monture' | 'lot' | ItemCategoryKey

export interface Choice {
  /** Identifiant enregistré en base (minuscules, chiffres, _). */
  value: string
  label: string
}

export interface StateChoice extends Choice {
  /** Définition commune à tous les vendeurs. */
  definition: string
}

/** Champs facultatifs ou obligatoires selon la catégorie (colonnes de item_listings). */
export type ItemFieldKey = 'brand' | 'model' | 'reference' | 'year' | 'color' | 'capacity' | 'dimensions'

export interface ItemFieldDef {
  key: ItemFieldKey
  label: string
  required: boolean
  placeholder?: string
  /** Chiffres et références : police à chasse fixe. */
  mono?: boolean
}

export interface ItemCategory {
  key: ItemCategoryKey
  /** Tuile « Que vendez-vous ? », pastille de /shop, badge. */
  label: string
  /** Tuile : exemples sous le libellé. */
  examples: string
  /** Pictogramme (chemin SVG 24 x 24, trait). */
  icon: string
  /** Section 1 du formulaire. */
  heading: string
  hint: string
  titlePlaceholder: string
  types: Choice[]
  states: StateChoice[]
  /** Champs de la grille de la section 1, dans l'ordre d'affichage. */
  fields: ItemFieldDef[]
  /** Champ « Compatibilité » (pièces détachées). */
  compatibility: boolean
  /** Date de péremption obligatoire (entretien). */
  expiry: boolean
  /** Champ « Dernier entretien », facultatif (matériel). */
  lastService: boolean
}

/** Pictogrammes de la maquette (VendreProduit). */
export const OFFER_ICONS: Record<OfferCategoryKey, string> = {
  monture:
    'M3 11h4.5a3.5 3.5 0 1 1-7 0M3 11a3.5 3.5 0 0 0 7 0m4 0a3.5 3.5 0 0 0 7 0m-7 0h7M10 11c.6-.8 1.4-1.2 2-1.2s1.4.4 2 1.2',
  lot: 'M4 8h16v11H4zM4 8l2-3h12l2 3M9 12h6',
  accessoire: 'M3 10c0-2 2-3.5 9-3.5S21 8 21 10v4c0 2-2 3.5-9 3.5S3 16 3 14zM3 12h18',
  entretien: 'M9 8h5v12H9zM10 8V5h3v3M13 5h3l1 2M7 13h2',
  piece: 'M12 3v7M9 6h6M8 10h8l-1 4H9zM12 14v7',
  materiel: 'M4 19h16M7 19v-4h10v4M9 15V9h6v6M12 9V5M10 5h4M8 12h1',
}

export const ITEM_CATEGORIES: Record<ItemCategoryKey, ItemCategory> = {
  accessoire: {
    key: 'accessoire',
    label: 'Accessoires',
    examples: 'Étuis, cordons, présentoirs',
    icon: OFFER_ICONS.accessoire,
    heading: 'Quel accessoire ?',
    hint: 'Décrivez-le comme vous le chercheriez.',
    titlePlaceholder: 'Ex. Étuis rigides noirs, lot de 50',
    types: [
      { value: 'etuis', label: 'Étuis' },
      { value: 'cordons', label: 'Cordons et chaînettes' },
      { value: 'presentoirs', label: 'Présentoirs' },
      { value: 'chiffons', label: 'Chiffons' },
      { value: 'autre', label: 'Autre' },
    ],
    states: [
      { value: 'neuf', label: 'Neuf', definition: "Jamais utilisé, emballage d'origine" },
      { value: 'tres_bon', label: 'Très bon état', definition: 'Utilisé en vitrine, sans défaut' },
      { value: 'bon', label: 'Bon état', definition: "Traces d'usage, décrites" },
    ],
    fields: [
      { key: 'brand', label: 'Marque', required: false, placeholder: 'Sans marque' },
      { key: 'color', label: 'Couleur', required: false, placeholder: 'Noir' },
      { key: 'dimensions', label: 'Dimensions', required: false, placeholder: '16 x 6 cm' },
    ],
    compatibility: false,
    expiry: false,
    lastService: false,
  },
  entretien: {
    key: 'entretien',
    label: 'Entretien',
    examples: 'Sprays, lingettes, microfibres',
    icon: OFFER_ICONS.entretien,
    heading: 'Quel produit ?',
    hint: 'Seuls les produits non entamés peuvent être vendus.',
    titlePlaceholder: 'Ex. Spray nettoyant 30 ml, carton de 100',
    types: [
      { value: 'sprays', label: 'Sprays' },
      { value: 'lingettes', label: 'Lingettes' },
      { value: 'microfibres', label: 'Microfibres' },
      { value: 'autre', label: 'Autre' },
    ],
    states: [
      { value: 'neuf_scelle', label: 'Neuf, scellé', definition: "Emballage d'origine fermé" },
      { value: 'neuf_carton_ouvert', label: 'Neuf, carton ouvert', definition: 'Produits scellés, carton entamé' },
      { value: 'fin_de_serie', label: 'Fin de série', definition: 'Ancien packaging, produit intact' },
    ],
    fields: [
      { key: 'brand', label: 'Marque', required: true, placeholder: 'Ex. Zeiss' },
      { key: 'capacity', label: 'Contenance', required: true, placeholder: 'Ex. 30 ml' },
    ],
    compatibility: false,
    expiry: true,
    lastService: false,
  },
  piece: {
    key: 'piece',
    label: 'Pièces détachées',
    examples: 'Plaquettes, charnières, vis',
    icon: OFFER_ICONS.piece,
    heading: 'Quelle pièce ?',
    hint: 'Indiquez la marque ou la compatibilité si vous la connaissez.',
    titlePlaceholder: 'Ex. Charnières flex, sachet de 20',
    types: [
      { value: 'plaquettes', label: 'Plaquettes' },
      { value: 'charnieres', label: 'Charnières' },
      { value: 'vis', label: 'Vis' },
      { value: 'branches', label: 'Branches' },
      { value: 'autre', label: 'Autre' },
    ],
    states: [
      { value: 'neuf', label: 'Neuf', definition: 'Jamais monté' },
      { value: 'recuperation', label: 'Récupération', definition: 'Démonté, en état de fonctionner' },
      { value: 'pour_pieces', label: 'Pour pièces', definition: 'À réparer ou à cannibaliser' },
    ],
    fields: [
      { key: 'brand', label: 'Marque', required: false, placeholder: 'Ex. Silhouette' },
      { key: 'reference', label: 'Référence', required: false, mono: true },
    ],
    compatibility: true,
    expiry: false,
    lastService: false,
  },
  materiel: {
    key: 'materiel',
    label: 'Matériel',
    examples: 'Frontofocomètre, meuleuse',
    icon: OFFER_ICONS.materiel,
    heading: 'Quel matériel ?',
    hint: "Marque, modèle et année aident l'acheteur à se décider.",
    titlePlaceholder: 'Ex. Frontofocomètre Nidek LM-1800P',
    types: [
      { value: 'frontofocometre', label: 'Frontofocomètre' },
      { value: 'meuleuse', label: 'Meuleuse' },
      { value: 'autorefractometre', label: 'Autoréfractomètre' },
      { value: 'lampe_a_fente', label: 'Lampe à fente' },
      { value: 'mobilier', label: 'Mobilier' },
      { value: 'autre', label: 'Autre' },
    ],
    states: [
      { value: 'parfait', label: 'Fonctionne parfaitement', definition: 'Testé, aucun défaut connu' },
      { value: 'a_reviser', label: 'Fonctionne, à réviser', definition: 'Utilisable, entretien conseillé' },
      { value: 'pour_pieces', label: 'Pour pièces', definition: 'Ne fonctionne pas ou incomplet' },
    ],
    fields: [
      { key: 'brand', label: 'Marque', required: true, placeholder: 'Ex. Nidek' },
      { key: 'model', label: 'Modèle', required: true, placeholder: 'Ex. LM-1800P' },
      { key: 'year', label: 'Année', required: false, placeholder: 'Ex. 2019', mono: true },
    ],
    compatibility: false,
    expiry: false,
    lastService: true,
  },
}

export const ITEM_CATEGORY_KEYS = Object.keys(ITEM_CATEGORIES) as ItemCategoryKey[]

/** Les 6 catégories, dans l'ordre des tuiles et des pastilles. */
export const OFFER_CATEGORIES: { key: OfferCategoryKey; tile: string; pill: string; examples: string }[] = [
  { key: 'monture', tile: 'Une monture', pill: 'Montures', examples: 'Vue, solaire, sport' },
  { key: 'lot', tile: 'Un lot de montures', pill: 'Lots de montures', examples: 'Plusieurs pièces, un prix' },
  ...ITEM_CATEGORY_KEYS.map((key) => ({
    key,
    tile: ITEM_CATEGORIES[key].label,
    pill: ITEM_CATEGORIES[key].label,
    examples: ITEM_CATEGORIES[key].examples,
  })),
]

export const OFFER_CATEGORY_KEYS = OFFER_CATEGORIES.map((c) => c.key)

export function isItemCategory(value: unknown): value is ItemCategoryKey {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ITEM_CATEGORIES, value)
}

export function isOfferCategory(value: unknown): value is OfferCategoryKey {
  return typeof value === 'string' && (OFFER_CATEGORY_KEYS as string[]).includes(value)
}

export function itemTypeLabel(category: string | null | undefined, type: string | null | undefined): string | null {
  if (!isItemCategory(category) || !type) return null
  return ITEM_CATEGORIES[category].types.find((t) => t.value === type)?.label ?? null
}

export function itemState(category: string | null | undefined, state: string | null | undefined): StateChoice | null {
  if (!isItemCategory(category) || !state) return null
  return ITEM_CATEGORIES[category].states.find((s) => s.value === state) ?? null
}

export function isValidItemType(category: ItemCategoryKey, type: string): boolean {
  return ITEM_CATEGORIES[category].types.some((t) => t.value === type)
}

export function isValidItemState(category: ItemCategoryKey, state: string): boolean {
  return ITEM_CATEGORIES[category].states.some((s) => s.value === state)
}

/** Libellé de la catégorie (pastille, badge), pour toutes les catégories. */
export function offerCategoryLabel(key: string | null | undefined): string | null {
  return OFFER_CATEGORIES.find((c) => c.key === key)?.pill ?? null
}

/** Date de péremption : "06/2028" (stockée au premier du mois). */
export function formatExpiry(value: string | null | undefined): string | null {
  if (!value) return null
  const m = /^(\d{4})-(\d{2})/.exec(value)
  return m ? `${m[2]}/${m[1]}` : null
}

/** Saisie "06/2028" ou "6/2028" vers "2028-06-01", sinon null. */
export function parseExpiry(input: string | null | undefined): string | null {
  const m = /^\s*(\d{1,2})\s*\/\s*(\d{4})\s*$/.exec(input ?? '')
  if (!m) return null
  const month = Number(m[1])
  const year = Number(m[2])
  if (month < 1 || month > 12 || year < 2000 || year > 2100) return null
  return `${year}-${String(month).padStart(2, '0')}-01`
}

export interface ItemSpecInput {
  category: string | null
  item_type?: string | null
  brand?: string | null
  model?: string | null
  year?: number | null
  capacity?: string | null
  quantity?: number | null
  expiry_date?: string | null
}

/** Ligne d'information d'une carte produit : marque, quantité, péremption si entretien. */
export function itemSpecLine(item: ItemSpecInput): string | null {
  const parts: (string | null | undefined)[] = []
  const brand = item.brand?.trim() || null
  parts.push(brand ?? itemTypeLabel(item.category, item.item_type))
  if (item.category === 'materiel') {
    parts.push(item.model?.trim(), item.year ? String(item.year) : null)
  }
  if (item.category === 'entretien') parts.push(item.capacity?.trim())
  if (item.quantity && item.quantity > 1) parts.push(`${item.quantity} pièces`)
  if (item.category === 'entretien') {
    const expiry = formatExpiry(item.expiry_date)
    if (expiry) parts.push(`péremption ${expiry}`)
  }
  const line = parts.filter(Boolean).join(' · ')
  return line || null
}

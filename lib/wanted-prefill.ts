/**
 * Recherche préremplie depuis une fiche vendue (bloc 13) : « Publier une
 * recherche pour ce modèle / ce produit » ouvre Mes recherches avec le
 * formulaire déjà rempli par des paramètres d'adresse. Rien n'est enregistré
 * tant que le membre ne clique pas sur Publier.
 *
 * Paramètres : categorie, type, titre (produit) ; marque, modele, verre, pont,
 * branche (monture). Tout est relu et contrôlé ici, jamais pris tel quel.
 */
import { WANTED_SIZE_RANGES } from '@/lib/copy/wanted'
import { ITEM_CATEGORIES, isItemCategory } from '@/lib/product-categories'
import type { WantedDefaults } from '@/components/wanted-items/WantedFields'

const BASE = '/dashboard/wanted-items'
const ANCHOR = '#nouvelle'

function href(params: Record<string, string | number | null | undefined>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== null && value !== undefined && String(value).trim()) query.set(key, String(value).trim())
  }
  const qs = query.toString()
  return `${BASE}${qs ? `?${qs}` : ''}${ANCHOR}`
}

/** Monture : marque, modèle et calibre (cotes entières seulement). */
export function wantedPrefillForUnit(unit: {
  brand: string | null
  model: string | null
  size_lens?: string | null
  size_bridge?: string | null
  size_temple?: string | null
}) {
  const size = (v: string | null | undefined) => (v && /^\s*\d{1,3}\s*$/.test(v) ? v.trim() : null)
  return href({
    categorie: 'monture',
    marque: unit.brand,
    modele: unit.model,
    verre: size(unit.size_lens),
    pont: size(unit.size_bridge),
    branche: size(unit.size_temple),
  })
}

/** Produit : catégorie, type et titre (et la marque si elle est connue). */
export function wantedPrefillForItem(item: { category: string; item_type: string; title: string; brand: string | null }) {
  return href({ categorie: item.category, type: item.item_type, titre: item.title, marque: item.brand })
}

type Params = Record<string, string | string[] | undefined>

const text = (value: string | string[] | undefined, max: number) => {
  const v = (Array.isArray(value) ? value[0] : value)?.trim()
  return v ? v.slice(0, max) : null
}

function size(value: string | string[] | undefined, key: keyof typeof WANTED_SIZE_RANGES) {
  const raw = text(value, 3)
  if (!raw || !/^\d+$/.test(raw)) return null
  const n = Number(raw)
  const { min, max } = WANTED_SIZE_RANGES[key]
  return n >= min && n <= max ? n : null
}

/** Valeurs de départ du formulaire, ou null sans paramètre reconnu. */
export function parseWantedPrefill(params: Params): WantedDefaults | null {
  const category = text(params.categorie, 20)
  if (isItemCategory(category)) {
    const type = text(params.type, 40)
    return {
      category,
      item_type: type && ITEM_CATEGORIES[category].types.some((t) => t.value === type) ? type : null,
      title: text(params.titre, 120),
      brand: text(params.marque, 100),
    }
  }
  if (category === 'monture') {
    return {
      category: 'monture',
      brand: text(params.marque, 100),
      model: text(params.modele, 255),
      size_lens: size(params.verre, 'size_lens'),
      size_bridge: size(params.pont, 'size_bridge'),
      size_temple: size(params.branche, 'size_temple'),
    }
  }
  return null
}

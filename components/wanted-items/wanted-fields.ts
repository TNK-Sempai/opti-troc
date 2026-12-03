import { WANTED_SIZE_RANGES, wantedDashboardCopy } from '@/lib/copy/wanted'
import { productWantedCopy } from '@/lib/copy/produits'
import { ITEM_CATEGORIES, isItemCategory } from '@/lib/product-categories'

type SizeKey = keyof typeof WANTED_SIZE_RANGES

const LABELS: Record<SizeKey, string> = {
  size_lens: wantedDashboardCopy.form.lens,
  size_bridge: wantedDashboardCopy.form.bridge,
  size_temple: wantedDashboardCopy.form.temple,
}

/**
 * Lit les champs d'une recherche (création ou modification). Le calibre est
 * facultatif ; une valeur hors des bornes de la base renvoie une erreur
 * lisible au lieu d'un refus technique.
 */
export function readWantedForm(formData: FormData):
  | { ok: true; values: Record<string, string | number | null> }
  | { ok: false; error: string } {
  // Produit (bloc 13) : type, titre, marque facultative, budget.
  const category = String(formData.get('category') ?? 'monture')
  if (isItemCategory(category)) {
    const title = String(formData.get('title') ?? '').trim()
    if (title.length < 3 || title.length > 120) return { ok: false, error: productWantedCopy.errors.title }
    const itemType = String(formData.get('item_type') ?? '').trim()
    if (itemType && !ITEM_CATEGORIES[category].types.some((t) => t.value === itemType)) {
      return { ok: false, error: productWantedCopy.errors.type }
    }
    const brand = String(formData.get('brand') ?? '').trim().slice(0, 100)
    return {
      ok: true,
      values: {
        category,
        item_type: itemType || null,
        title,
        brand: brand || null,
        model: null,
        reference: null,
        description: null,
        max_price: formData.get('max_price') ? parseFloat(formData.get('max_price') as string) : null,
        size_lens: null,
        size_bridge: null,
        size_temple: null,
      },
    }
  }

  const sizes: Record<SizeKey, number | null> = { size_lens: null, size_bridge: null, size_temple: null }
  for (const key of Object.keys(WANTED_SIZE_RANGES) as SizeKey[]) {
    const raw = String(formData.get(key) ?? '').trim()
    if (!raw) continue
    const value = Number(raw)
    const { min, max } = WANTED_SIZE_RANGES[key]
    if (!Number.isInteger(value) || value < min || value > max) {
      return { ok: false, error: wantedDashboardCopy.form.sizeRange(LABELS[key], min, max) }
    }
    sizes[key] = value
  }

  return {
    ok: true,
    values: {
      // Mêmes champs et même conversion qu'avant pour la marque, le modèle,
      // la référence, la description et le budget.
      category: 'monture',
      item_type: null,
      title: null,
      brand: formData.get('brand') as string,
      model: formData.get('model') as string,
      reference: formData.get('reference') as string,
      description: formData.get('description') as string,
      max_price: formData.get('max_price') ? parseFloat(formData.get('max_price') as string) : null,
      ...sizes,
    },
  }
}

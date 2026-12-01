import { WANTED_SIZE_RANGES, wantedDashboardCopy } from '@/lib/copy/wanted'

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
      brand: formData.get('brand') as string,
      model: formData.get('model') as string,
      reference: formData.get('reference') as string,
      description: formData.get('description') as string,
      max_price: formData.get('max_price') ? parseFloat(formData.get('max_price') as string) : null,
      ...sizes,
    },
  }
}

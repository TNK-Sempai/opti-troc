/**
 * Validation d'une annonce produit (bloc 13), entièrement pilotée par
 * lib/product-categories.ts : types, états, champs obligatoires, péremption.
 * Module pur, utilisé par le formulaire (navigateur) et par l'action serveur.
 */
import {
  ITEM_CATEGORIES,
  isItemCategory,
  isValidItemState,
  isValidItemType,
  parseExpiry,
  type ItemCategoryKey,
  type ItemFieldKey,
} from '@/lib/product-categories'
import { deliveryCopy, productFormCopy } from '@/lib/copy/produits'

/** Saisie brute du formulaire. */
export interface ItemInput {
  category: string
  itemType: string
  title: string
  brand: string
  model: string
  reference: string
  year: string
  color: string
  capacity: string
  dimensions: string
  compatibility: string
  condition: string
  /** "MM/AAAA" */
  expiry: string
  lastService: string
  quantity: number
  price: number
  description: string
  allowHandDelivery: boolean
  allowShipping: boolean
}

/** Valeurs prêtes pour la base (item_listings et listings.allow_shipping). */
export interface ItemValues {
  category: ItemCategoryKey
  item_type: string
  title: string
  brand: string | null
  model: string | null
  reference: string | null
  year: number | null
  color: string | null
  capacity: string | null
  dimensions: string | null
  compatibility: string | null
  condition: string
  expiry_date: string | null
  last_service: string | null
  quantity: number
  price: number
  description: string
  allow_hand_delivery: boolean
  allow_shipping: boolean
}

export type ItemErrorKey =
  | 'category'
  | 'itemType'
  | 'title'
  | ItemFieldKey
  | 'compatibility'
  | 'condition'
  | 'expiry'
  | 'lastService'
  | 'quantity'
  | 'price'
  | 'description'
  | 'delivery'

export type ItemErrors = Partial<Record<ItemErrorKey, string>>

const MAX: Partial<Record<ItemErrorKey, number>> = {
  brand: 100,
  model: 120,
  reference: 100,
  color: 60,
  capacity: 60,
  dimensions: 60,
  compatibility: 200,
  lastService: 120,
}

const clean = (value: string | null | undefined) => {
  const v = (value ?? '').trim()
  return v ? v : null
}

/**
 * Brouillon : seuls les champs exigés par la base (type, titre, état,
 * quantité, prix, péremption pour l'entretien). Publication : tout.
 */
export function validateItemInput(
  input: ItemInput,
  { draft = false }: { draft?: boolean } = {}
): { ok: true; values: ItemValues } | { ok: false; errors: ItemErrors } {
  const e = productFormCopy.errors
  const errors: ItemErrors = {}

  if (!isItemCategory(input.category)) return { ok: false, errors: { category: e.category } }
  const category = input.category
  const def = ITEM_CATEGORIES[category]

  if (!input.itemType || !isValidItemType(category, input.itemType)) errors.itemType = e.type

  const title = clean(input.title)
  if (!title || title.length < 3 || title.length > 120) errors.title = e.title

  if (!input.condition || !isValidItemState(category, input.condition)) errors.condition = e.state

  const fields: Partial<Record<ItemFieldKey, string | null>> = {}
  for (const field of def.fields) {
    const value = clean(input[field.key])
    fields[field.key] = value
    if (!draft && field.required && !value) errors[field.key] = e.required(field.label)
  }
  for (const key of Object.keys(MAX) as ItemErrorKey[]) {
    const raw = key in input ? (input as unknown as Record<string, string>)[key] : ''
    if (typeof raw === 'string' && raw.trim().length > (MAX[key] ?? Infinity)) errors[key] = e.tooLong
  }

  let year: number | null = null
  if (fields.year) {
    const n = Number(fields.year)
    if (!Number.isInteger(n) || n < 1950 || n > 2100) errors.year = e.year
    else year = n
  }

  // La base exige la péremption pour l'entretien, même en brouillon.
  const expiry = def.expiry ? parseExpiry(input.expiry) : null
  if (def.expiry && !expiry) errors.expiry = e.expiry

  const quantity = Number(input.quantity)
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) errors.quantity = e.quantity

  const price = Number(input.price)
  if (!Number.isFinite(price) || price <= 0 || price > 999999.99) errors.price = e.price

  const description = (input.description ?? '').trim()
  if (description.length > 2000 || (!draft && description.length < 20)) errors.description = e.description

  if (!draft && !input.allowHandDelivery && !input.allowShipping) errors.delivery = deliveryCopy.required

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    values: {
      category,
      item_type: input.itemType,
      title: title!,
      brand: fields.brand ?? null,
      model: fields.model ?? null,
      reference: fields.reference ?? null,
      year,
      color: fields.color ?? null,
      capacity: fields.capacity ?? null,
      dimensions: fields.dimensions ?? null,
      compatibility: def.compatibility ? clean(input.compatibility) : null,
      condition: input.condition,
      expiry_date: expiry,
      last_service: def.lastService ? clean(input.lastService) : null,
      quantity,
      price: Math.round(price * 100) / 100,
      description,
      allow_hand_delivery: !!input.allowHandDelivery,
      allow_shipping: !!input.allowShipping,
    },
  }
}

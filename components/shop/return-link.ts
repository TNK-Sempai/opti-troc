/**
 * Lien "Retour aux résultats" : la carte d'une annonce transmet l'URL de la
 * liste dans ?from=, la fiche ne l'accepte que si c'est bien un chemin /shop.
 */

const SHOP_PATH = /^\/shop(\?[^\s#\\]*)?$/
const MAX_LENGTH = 600

/** URL de retour acceptée (chemin /shop avec ses paramètres), sinon null. */
export function safeShopReturn(from: unknown): string | null {
  if (typeof from !== 'string' || from.length > MAX_LENGTH) return null
  if (!SHOP_PATH.test(from) || from.includes('//')) return null
  return from
}

/** Lien d'une fiche, avec l'URL de la liste d'origine si elle est fournie. */
export function listingHref(id: string, from?: string | null): string {
  const base = `/listing/${id}`
  const safe = safeShopReturn(from)
  return safe ? `${base}?from=${encodeURIComponent(safe)}` : base
}

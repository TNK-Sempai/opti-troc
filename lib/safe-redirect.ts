/**
 * Retour après connexion : seule une adresse interne est acceptée.
 * Commence par « / », pas par « // » ni « /\ » (adresse externe déguisée),
 * sans caractère de contrôle. Sinon : null (l'appelant choisit /dashboard).
 */
export const LOGIN_REDIRECT_PARAM = 'redirect'
const MAX_LENGTH = 2000

export function safeInternalPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_LENGTH) return null
  // « /\ » est lu comme « // » par certains navigateurs : refusé aussi.
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null
  if (/[\u0000-\u001f\u007f]/.test(value)) return null
  return value
}

/** /login avec l'adresse demandée (chemin et paramètres) en paramètre de retour. */
export function loginHref(path: string): string {
  const safe = safeInternalPath(path)
  return safe ? `/login?${LOGIN_REDIRECT_PARAM}=${encodeURIComponent(safe)}` : '/login'
}

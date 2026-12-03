/**
 * Sources d'inscription suivies (?ref=), bloc 12. Liste fermée : toute autre
 * valeur est ignorée. La même liste est imposée en base (contrainte CHECK de
 * user_profiles.signup_ref) : ajouter une source = l'ajouter ici ET dans une
 * migration.
 *
 * Aucun cookie : la source vit dans le sessionStorage de l'onglet, jusqu'à
 * l'inscription.
 */
export const SIGNUP_REFS = {
  beoptic: { label: 'BE OPTIC' },
} as const

export type SignupRef = keyof typeof SIGNUP_REFS

/** Clé du sessionStorage. */
export const SIGNUP_REF_STORAGE_KEY = 'opti-troc:signup-ref'

/** Paramètre d'adresse lu à l'arrivée. */
export const SIGNUP_REF_PARAM = 'ref'

export function isSignupRef(value: unknown): value is SignupRef {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SIGNUP_REFS, value)
}

/** Libellé affiché dans l'admin ("BE OPTIC"), ou null. */
export function signupRefLabel(value: string | null | undefined): string | null {
  return isSignupRef(value) ? SIGNUP_REFS[value].label : null
}

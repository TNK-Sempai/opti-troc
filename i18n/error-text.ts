/**
 * Codes d'erreur stables renvoyés par les schémas zod (lib/validations) et
 * par les actions serveur, traduits à l'affichage dans la langue de la page.
 *
 * Un code est cherché dans validation.<code> puis errors.<code>. Il peut
 * porter un nombre : « tooManyRequests:42 » donne le paramètre {seconds}.
 * Un texte qui n'est pas un code connu (message brut de Supabase, de
 * Cloudinary, ou texte déjà traduit) est rendu tel quel.
 */

type Bag = Record<string, unknown>
type Translate = (key: string, values?: Record<string, string | number>) => string

/** Nom du paramètre porté par un code (« code:valeur »). */
const PARAM: Record<string, string> = { tooManyRequests: 'seconds' }

export const ERROR_NAMESPACES = ['validation', 'errors'] as const

/** Code avec un nombre : « tooManyRequests:42 ». */
export function errorCode(code: string, value?: number): string {
  return value === undefined ? code : `${code}:${value}`
}

export function resolveErrorText(messages: Bag, t: Translate, value: string | null | undefined): string {
  if (!value) return ''
  const sep = value.indexOf(':')
  const code = sep > 0 ? value.slice(0, sep) : value
  const arg = sep > 0 ? value.slice(sep + 1) : ''
  for (const ns of ERROR_NAMESPACES) {
    const bag = messages[ns] as Bag | undefined
    if (bag && typeof bag[code] === 'string') {
      return t(`${ns}.${code}`, PARAM[code] ? { [PARAM[code]]: arg } : undefined)
    }
  }
  return value
}

/**
 * Langues du site et petites fonctions d'adresse, sans dépendance à
 * next-intl : utilisables partout (proxy, serveur, navigateur, e-mails).
 */

export const LOCALES = ['fr', 'nl', 'en'] as const
export type AppLocale = (typeof LOCALES)[number]

/** Langue de référence, servie sans préfixe à la racine. */
export const DEFAULT_LOCALE: AppLocale = 'fr'

/**
 * Langues publiées pour les moteurs de recherche : hreflang, sitemap et
 * indexation. Tant qu'une langue n'est pas traduite, ses pages restent
 * accessibles mais en noindex, sans hreflang ni sitemap : pas de copie du
 * français indexée sous /nl ou /en, et SEO français inchangé.
 * Ajouter 'nl' puis 'en' ici quand leurs traductions sont en ligne.
 */
export const INDEXED_LOCALES: readonly AppLocale[] = ['fr']

export function isIndexedLocale(locale: AppLocale): boolean {
  return INDEXED_LOCALES.includes(locale)
}

/**
 * Langues proposées par le sélecteur de langue. Avec une seule langue, le
 * sélecteur n'est affiché nulle part (les adresses /nl et /en restent
 * accessibles, en noindex tant qu'elles ne sont pas dans INDEXED_LOCALES).
 * Ajouter 'nl' puis 'en' quand leurs traductions sont en ligne.
 */
export const ENABLED_LOCALES: readonly AppLocale[] = ['fr']

/**
 * Langues du sélecteur : ENABLED_LOCALES, ou toutes les langues si
 * NEXT_PUBLIC_SHOW_LOCALE_SWITCHER=1 (aperçu local ; valeur lue au build).
 */
export function switcherLocales(): readonly AppLocale[] {
  return process.env.NEXT_PUBLIC_SHOW_LOCALE_SWITCHER === '1' ? LOCALES : ENABLED_LOCALES
}

/** Cookie du choix explicite de langue (posé par le sélecteur seulement). */
export const LOCALE_COOKIE = 'NEXT_LOCALE'

/** Durée du cookie de langue : 1 an. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/** Langue Intl utilisée pour les dates, nombres et prix. */
export const INTL_LOCALES: Record<AppLocale, string> = {
  fr: 'fr-BE',
  nl: 'nl-BE',
  en: 'en-GB',
}

/** og:locale par langue. */
export const OG_LOCALES: Record<AppLocale, string> = {
  fr: 'fr_BE',
  nl: 'nl_BE',
  en: 'en_GB',
}

/** Nom de chaque langue dans sa propre langue (sélecteur). */
export const LOCALE_NAMES: Record<AppLocale, string> = {
  fr: 'Français',
  nl: 'Nederlands',
  en: 'English',
}

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** Préfixe d'adresse d'une langue : '' pour le français, '/nl' sinon. */
export function localePrefix(locale: AppLocale): string {
  return locale === DEFAULT_LOCALE ? '' : `/${locale}`
}

/**
 * Adresse dans une langue, à partir d'une adresse sans préfixe
 * ('/dashboard?x=1' devient '/nl/dashboard?x=1'). '/' devient '/nl'.
 */
export function localizePath(path: string, locale: AppLocale): string {
  const prefix = localePrefix(locale)
  if (!prefix) return path
  if (path === '/' || path === '') return prefix
  if (path.startsWith('/?')) return `${prefix}${path.slice(1)}`
  return `${prefix}${path}`
}

/** Sépare la langue du chemin : '/nl/dashboard' donne { locale: 'nl', path: '/dashboard' }. */
export function splitLocale(pathname: string): { locale: AppLocale; path: string; prefixed: boolean } {
  const match = /^\/([a-z]{2})(?=\/|$)/.exec(pathname)
  if (match && isAppLocale(match[1]) && match[1] !== DEFAULT_LOCALE) {
    const rest = pathname.slice(match[0].length)
    return { locale: match[1], path: rest === '' ? '/' : rest, prefixed: true }
  }
  return { locale: DEFAULT_LOCALE, path: pathname, prefixed: false }
}

/**
 * Langue préférée hors adresse (contextes sans chemin : serveur, e-mails) :
 * cookie NEXT_LOCALE, puis Accept-Language, puis français.
 * Ne sert JAMAIS à rediriger la racine française.
 */
export function preferredLocale(cookieValue: string | undefined | null, acceptLanguage: string | null): AppLocale {
  if (isAppLocale(cookieValue)) return cookieValue
  if (acceptLanguage) {
    const ranked = acceptLanguage
      .split(',')
      .map((part) => {
        const [tag, q] = part.trim().split(';q=')
        return { lang: tag.toLowerCase().split('-')[0], q: q ? Number(q) : 1 }
      })
      .filter((x) => x.lang && !Number.isNaN(x.q))
      .sort((a, b) => b.q - a.q)
    for (const { lang } of ranked) if (isAppLocale(lang)) return lang
  }
  return DEFAULT_LOCALE
}

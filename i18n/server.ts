import { getLocale, getMessages, getTranslations } from 'next-intl/server'
import { resolveErrorText } from './error-text'
import { redirect } from './navigation'
import { isAppLocale, DEFAULT_LOCALE, type AppLocale } from '@/lib/i18n/locales'
import type { Messages, Namespace } from './messages'

/** Langue de la requête en cours (serveur), typée. */
export async function currentLocale(): Promise<AppLocale> {
  const locale = await getLocale()
  return isAppLocale(locale) ? locale : DEFAULT_LOCALE
}

/**
 * redirect() de Next.js qui garde la langue de la requête :
 * '/login' devient '/nl/login' sur une page néerlandaise, reste '/login'
 * en français. À utiliser dans les pages, layouts et actions serveur.
 */
export async function localeRedirect(href: string): Promise<never> {
  return redirect({ href, locale: await currentLocale() })
}

/**
 * Textes d'un espace de noms, tels quels (composants serveur, métadonnées,
 * actions). Même forme que l'ancien objet de lib/copy.
 *
 *   const { homeHero } = await getCopy('home')
 *
 * Les phrases avec un nombre, un prix ou une date sont des messages ICU :
 * const t = await getTranslations('home') puis t('homeHero.placesAfter', { count }).
 */
export async function getCopy<N extends Namespace>(namespace: N, locale?: AppLocale): Promise<Messages[N]> {
  const t = await getTranslations({ locale: locale ?? (await currentLocale()) })
  // t.raw typé n'accepte que les clés de messages ; ici, un espace de noms entier.
  return (t.raw as (key: string) => unknown)(namespace) as Messages[N]
}

/**
 * Code d'erreur (zod, action) traduit dans la langue de la requête, pour une
 * action qui renvoie un texte déjà prêt. Voir i18n/error-text.ts.
 */
export async function getErrorText(value: string | null | undefined): Promise<string> {
  const [messages, t] = await Promise.all([getMessages(), getTranslations()])
  return resolveErrorText(
    messages as Record<string, unknown>,
    t as unknown as (key: string, values?: Record<string, string | number>) => string,
    value
  )
}

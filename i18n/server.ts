import { getLocale } from 'next-intl/server'
import { redirect } from './navigation'
import { isAppLocale, DEFAULT_LOCALE, type AppLocale } from '@/lib/i18n/locales'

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

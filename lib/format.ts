/**
 * Formats de dates, de nombres et de prix selon la langue (Intl).
 * Langues Intl : fr-BE, nl-BE, en-GB (lib/i18n/locales.ts). Fuseau des
 * dates : Europe/Paris (comme avant).
 *
 * Français : résultat identique à avant (« 129 € », « 14,99 € »,
 * « 116,10 », dates fr-FR), à un détail près : l'espace avant « € » est
 * insécable (le montant ne se sépare plus de son symbole en fin de ligne).
 * Pas de séparateur de milliers (« 1290 € »), comme avant.
 */
import { DEFAULT_LOCALE, INTL_LOCALES, type AppLocale } from '@/lib/i18n/locales'

export const TIME_ZONE = 'Europe/Paris'

const intl = (locale: AppLocale) => INTL_LOCALES[locale] ?? INTL_LOCALES[DEFAULT_LOCALE]

/**
 * Prix en euros avec symbole : « 129 € », « 14,99 € » (fr), « € 14,99 » (nl),
 * « €14.99 » (en). Entier sans décimales, sinon deux décimales.
 */
export function formatPrice(amount: number, locale: AppLocale = DEFAULT_LOCALE): string {
  const decimals = Number.isInteger(amount) ? 0 : 2
  return new Intl.NumberFormat(intl(locale), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: false,
  }).format(amount)
}

/** Prix en euros avec symbole (même chose que formatPrice, nom historique). */
export function euros(amount: number, locale: AppLocale = DEFAULT_LOCALE): string {
  return formatPrice(amount, locale)
}

/** Montant sans symbole, toujours deux décimales : « 116,10 » (fr), « 116.10 » (en). */
export function formatAmount(amount: number, locale: AppLocale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(intl(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(amount)
}

/** Nombre court (pourcentage, quantité) : « 10 », « 7,5 » (fr), « 7.5 » (en). */
export function formatNumber(value: number, locale: AppLocale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(intl(locale), { maximumFractionDigits: 2, useGrouping: false }).format(value)
}

/** Date selon les options Intl, fuseau Europe/Paris par défaut. */
export function formatDate(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = {},
  locale: AppLocale = DEFAULT_LOCALE
): string {
  return new Date(value).toLocaleDateString(intl(locale), { timeZone: TIME_ZONE, ...options })
}

/** Heure selon les options Intl, fuseau Europe/Paris par défaut. */
export function formatTime(
  value: string | number | Date,
  options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' },
  locale: AppLocale = DEFAULT_LOCALE
): string {
  return new Date(value).toLocaleTimeString(intl(locale), { timeZone: TIME_ZONE, ...options })
}

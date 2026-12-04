/**
 * Prix des formules, partagés entre le serveur et le client (aucune
 * dépendance serveur ici). Les montants réellement facturés restent ceux
 * des tarifs Stripe : ces constantes servent à l'affichage et aux calculs
 * d'aperçu, elles doivent rester alignées avec Stripe.
 */
import { formatAmount, formatNumber } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

/** Formule annuelle, en euros. */
export const ANNUAL_PRICE_EUROS = 129

/** Formule mensuelle, en euros. */
export const MONTHLY_PRICE_EUROS = 14.99

/** Frais de souscription de l'offre de lancement, en euros. */
export const EARLY_BIRD_FEE_EUROS = 3

/**
 * Prix de la première année avec un code promo en pourcentage, arrondi au
 * centime comme Stripe (ex. 10 % de 129 = 116.10).
 */
export function computeFirstYearPrice(percentOff: number): number {
  const discounted = ANNUAL_PRICE_EUROS * (1 - percentOff / 100)
  return Math.round(discounted * 100) / 100
}

/** Offre de lancement : nombre de places annoncé, et de places à 0 € (affichage). */
export const LAUNCH_TOTAL_PLACES = 500
export const LAUNCH_FREE_PLACES = 50

/** Formule annuelle ramenée au mois, arrondie au centime (10,75). */
export const ANNUAL_PRICE_PER_MONTH_EUROS = Math.round((ANNUAL_PRICE_EUROS / 12) * 100) / 100

/** Économie de l'annuel par rapport à 12 mois de mensuel, arrondie à l'euro (51). */
export const ANNUAL_SAVING_EUROS = Math.round(MONTHLY_PRICE_EUROS * 12 - ANNUAL_PRICE_EUROS)

/** Montant en euros sans symbole, deux décimales (ex. "116,10" en français). */
export function formatEuros(amount: number, locale?: AppLocale): string {
  return formatAmount(amount, locale)
}

/** Pourcentage sans décimales inutiles (ex. 10 et non "10.00", "7,5" en français). */
export function formatPercent(percentOff: number, locale?: AppLocale): string {
  return formatNumber(percentOff, locale)
}

/** Normalisation d'un code saisi : sans espaces, en majuscules. */
export function normalizePromoCode(code: string): string {
  return code.replace(/\s+/g, '').toUpperCase()
}

/** Mention fiscale affichée sous les prix. Source unique. */
export const VAT_MENTION = 'TVA non applicable, régime de franchise'

/**
 * Texte de l'offre de lancement pour les emails. Ne jamais écrire
 * de durée en mois : l'essai est de 90 jours.
 */
export function getLaunchOfferEmailText(feeWaived: boolean): string {
  return feeWaived
    ? `Offre de lancement : ${EARLY_BIRD_FEE_EUROS} euros offerts, dans la limite des places. 90 jours d'essai, carte bancaire obligatoire. Sans résiliation avant la fin de l'essai, ${ANNUAL_PRICE_EUROS} euros seront prélevés, puis chaque année. Résiliable à tout moment.`
    : `Offre de lancement : ${EARLY_BIRD_FEE_EUROS} euros aujourd'hui, 90 jours d'essai, puis ${ANNUAL_PRICE_EUROS} euros par an. Renouvellement automatique, résiliable à tout moment.`
}

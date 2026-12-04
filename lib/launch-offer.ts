/**
 * État de l'offre de lancement (Early Bird), en lecture seule.
 *
 * Serveur uniquement : utilise la clé de service. Ne pas importer depuis un
 * composant client (le paquet server-only n'est pas installé, d'où ce rappel).
 *
 * Source de vérité : offer_redemptions (usages réservés ou confirmés) et les
 * plafonds de promo_counter. promo_counter.early_adopters_count n'est plus lu.
 */
import { supabaseAdmin } from '@/lib/supabase/admin'
import { formatDate } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

/** Une réservation plus ancienne est considérée comme abandonnée. */
const RESERVATION_TTL_MS = 2 * 60 * 60 * 1000

/** Essai de l'offre de lancement avant le premier prélèvement annuel. */
export const EARLY_BIRD_TRIAL_DAYS = 90

/**
 * Date du premier prélèvement de 129 euros (aujourd'hui + 90 jours), au
 * format jj/mm/aaaa, heure de Bruxelles. Stripe démarre l'essai à la
 * création de l'abonnement, donc au paiement : la session expire après
 * 30 minutes, l'écart possible est d'un jour autour de minuit.
 */
export function getEarlyBirdChargeDateLabel(now: Date = new Date(), locale?: AppLocale): string {
  const chargeDate = new Date(now.getTime() + EARLY_BIRD_TRIAL_DAYS * 24 * 60 * 60 * 1000)
  return formatDate(chargeDate, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Brussels' }, locale)
}

const DEFAULT_MAX_EARLY_ADOPTERS = 500
const DEFAULT_MAX_FREE_EARLY_ADOPTERS = 50

export type LaunchOfferReason = 'full' | 'already_used' | 'vat_used' | 'no_vat' | 'error'

export interface LaunchOfferCounts {
  placesLeft: number
  freeLeft: number
}

export interface LaunchOfferStatus extends LaunchOfferCounts {
  available: boolean
  feeWaived: boolean
  reason: LaunchOfferReason | null
}

/** Même règle que la fonction SQL normalize_vat. */
export function normalizeVat(vat: string | null | undefined): string | null {
  const normalized = (vat ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase()
  return normalized === '' ? null : normalized
}

/** Filtre PostgREST : confirmé, ou réservé depuis moins de 2 heures. */
function activeRedemptionFilter(): string {
  const since = new Date(Date.now() - RESERVATION_TTL_MS).toISOString()
  return `status.eq.confirmed,and(status.eq.reserved,reserved_at.gt.${since})`
}

class LaunchOfferReadError extends Error {
  constructor(
    step: string,
    readonly details: { code?: string; message: string }
  ) {
    super(`${step}: ${details.message}`)
  }
}

async function readCounts(): Promise<LaunchOfferCounts> {
  const { data: settings, error: settingsError } = await supabaseAdmin
    .from('promo_counter')
    .select('max_early_adopters, max_free_early_adopters')
    .eq('id', 1)
    .maybeSingle()

  if (settingsError) throw new LaunchOfferReadError('promo_counter', settingsError)

  const maxPlaces = settings?.max_early_adopters ?? DEFAULT_MAX_EARLY_ADOPTERS
  const maxFree = settings?.max_free_early_adopters ?? DEFAULT_MAX_FREE_EARLY_ADOPTERS
  const filter = activeRedemptionFilter()

  const { count: used, error: usedError } = await supabaseAdmin
    .from('offer_redemptions')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'early_bird')
    .or(filter)

  if (usedError) throw new LaunchOfferReadError('offer_redemptions (places)', usedError)

  const { count: usedFree, error: usedFreeError } = await supabaseAdmin
    .from('offer_redemptions')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'early_bird')
    .eq('fee_waived', true)
    .or(filter)

  if (usedFreeError) throw new LaunchOfferReadError('offer_redemptions (gratuités)', usedFreeError)

  return {
    placesLeft: Math.max(0, maxPlaces - (used ?? 0)),
    freeLeft: Math.max(0, maxFree - (usedFree ?? 0)),
  }
}

function logReadError(context: string, err: unknown, extra: Record<string, unknown> = {}) {
  const details =
    err instanceof LaunchOfferReadError
      ? err.details
      : { message: err instanceof Error ? err.message : String(err) }
  console.error(`[launch-offer.${context}] Lecture impossible`, {
    ...extra,
    code: details.code,
    message: err instanceof Error ? err.message : details.message,
  })
}

/** Places et gratuités restantes, sans utilisateur (pages publiques). */
export async function getLaunchOfferCounts(): Promise<LaunchOfferCounts> {
  try {
    return await readCounts()
  } catch (err) {
    logReadError('getLaunchOfferCounts', err)
    return { placesLeft: 0, freeLeft: 0 }
  }
}

/**
 * Éligibilité d'un utilisateur à l'offre de lancement. Ne réserve rien :
 * la réservation atomique reste à faire au moment du checkout.
 */
export async function getLaunchOfferStatus({
  userId,
  vat,
}: {
  userId: string
  vat: string | null | undefined
}): Promise<LaunchOfferStatus> {
  try {
    const counts = await readCounts()
    const unavailable = (reason: LaunchOfferReason): LaunchOfferStatus => ({
      available: false,
      feeWaived: false,
      reason,
      ...counts,
    })

    // Raisons propres à l'utilisateur d'abord, la capacité ensuite.
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .select('early_bird_used_at')
      .eq('id', userId)
      .maybeSingle()

    if (profileError) throw new LaunchOfferReadError('user_profiles', profileError)
    if (profile?.early_bird_used_at) return unavailable('already_used')

    const vatNormalized = normalizeVat(vat)
    if (!vatNormalized) return unavailable('no_vat')

    // Une seule offre par n° de TVA, tous types confondus (early_bird, promo).
    // Seules les lignes early_bird de l'utilisateur lui-même sont ignorées
    // (sa propre réservation en cours) ; ses lignes promo comptent.
    const { data: vatRows, error: vatError } = await supabaseAdmin
      .from('offer_redemptions')
      .select('user_id, kind')
      .eq('vat_normalized', vatNormalized)
      .or(activeRedemptionFilter())

    if (vatError) throw new LaunchOfferReadError('offer_redemptions (TVA)', vatError)
    const vatTaken = (vatRows ?? []).some(
      (row) => !(row.user_id === userId && row.kind === 'early_bird')
    )
    if (vatTaken) return unavailable('vat_used')

    if (counts.placesLeft <= 0) return unavailable('full')

    return {
      available: true,
      feeWaived: counts.freeLeft > 0,
      reason: null,
      ...counts,
    }
  } catch (err) {
    logReadError('getLaunchOfferStatus', err, { userId })
    return { available: false, feeWaived: false, reason: 'error', placesLeft: 0, freeLeft: 0 }
  }
}

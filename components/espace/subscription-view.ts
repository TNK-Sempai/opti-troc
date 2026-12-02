/**
 * Lecture de l'abonnement pour l'affichage (aperçu et profil). Sans accès
 * réseau, mais serveur uniquement (lib/launch-offer). Prend les colonnes de user_profiles écrites par le webhook Stripe.
 */
import { hasActiveSubscription } from '@/lib/subscription'
import { EARLY_BIRD_TRIAL_DAYS } from '@/lib/launch-offer'
import { EARLY_BIRD_FEE_EUROS } from '@/lib/pricing'
import { euros } from '@/lib/copy/home'
import { subscriptionCopy as c } from '@/lib/copy/espace'

export interface SubscriptionFields {
  subscription_status?: string | null
  subscription_plan?: string | null
  trial_ends_at?: string | null
  early_bird_used_at?: string | null
  early_bird_fee_waived?: boolean | null
}

export type SubscriptionTone = 'ok' | 'gold' | 'warn' | 'neutral'

export interface LaunchTrial {
  start: string
  end: string
  /** Jour courant de l'essai, de 1 à 90. */
  day: number
  /** Durée totale de l'essai en jours. */
  total: number
  /** Avancement de 0 à 100. */
  percent: number
}

export interface SubscriptionView {
  planLabel: string
  statusLabel: string
  tone: SubscriptionTone
  /** Abonnement Stripe existant : le portail sert à le gérer. */
  hasBillingAccount: boolean
  /** Essai de l'offre de lancement en cours, avec sa date de fin. */
  launchTrial: LaunchTrial | null
  /** Autre essai en cours (date de fin connue). */
  otherTrialEnd: string | null
  pastDue: boolean
  /** Montant payé à la souscription de l'offre de lancement. */
  launchFee: string
}

const DAY = 86_400_000

export function subscriptionView(p: SubscriptionFields, now = new Date()): SubscriptionView {
  const status = p.subscription_status ?? null
  const plan = p.subscription_plan ?? null
  const trialing = status === 'trialing' && !!p.trial_ends_at

  let launchTrial: LaunchTrial | null = null
  if (trialing && plan === 'early_bird' && p.trial_ends_at) {
    const end = new Date(p.trial_ends_at)
    const start = p.early_bird_used_at ? new Date(p.early_bird_used_at) : new Date(end.getTime() - EARLY_BIRD_TRIAL_DAYS * DAY)
    const elapsed = Math.floor((now.getTime() - start.getTime()) / DAY) + 1
    const day = Math.min(EARLY_BIRD_TRIAL_DAYS, Math.max(1, elapsed))
    launchTrial = {
      start: start.toISOString(),
      end: end.toISOString(),
      day,
      total: EARLY_BIRD_TRIAL_DAYS,
      percent: Math.round((day / EARLY_BIRD_TRIAL_DAYS) * 100),
    }
  }

  const tone: SubscriptionTone =
    status === 'active' ? 'ok' : status === 'trialing' ? 'gold' : status === 'past_due' ? 'warn' : 'neutral'

  return {
    planLabel: (plan && c.plans[plan]) || c.planFallback,
    statusLabel: status ? c.status[status] ?? status : c.noStatus,
    tone,
    hasBillingAccount: hasActiveSubscription(status, { allowPastDue: true }),
    launchTrial,
    otherTrialEnd: trialing && !launchTrial ? p.trial_ends_at ?? null : null,
    pastDue: status === 'past_due',
    launchFee: euros(p.early_bird_fee_waived ? 0 : EARLY_BIRD_FEE_EUROS),
  }
}

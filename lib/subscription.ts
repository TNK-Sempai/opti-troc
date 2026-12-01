/**
 * Règles d'accès selon `user_profiles.subscription_status`, qui contient le
 * statut Stripe brut (active, trialing, past_due, canceled, unpaid…) écrit
 * par le webhook. Toute gate d'abonnement doit passer par ici plutôt que de
 * comparer à 'active'.
 */

/** Abonnement en règle : peut tout faire, y compris créer des annonces. */
export const ACTIVE_SUBSCRIPTION_STATUSES = ['active', 'trialing'] as const

/**
 * Accès maintenu : abonnement en règle + délai de grâce pendant les relances
 * de paiement (past_due). Sert aussi à refuser un second abonnement.
 */
export const ACCESS_SUBSCRIPTION_STATUSES = ['active', 'trialing', 'past_due'] as const

interface HasActiveSubscriptionOptions {
  /** Accepter past_due (délai de grâce). Faux par défaut. */
  allowPastDue?: boolean
}

export function hasActiveSubscription(
  status: string | null | undefined,
  { allowPastDue = false }: HasActiveSubscriptionOptions = {}
): boolean {
  if (!status) return false
  const allowed: readonly string[] = allowPastDue
    ? ACCESS_SUBSCRIPTION_STATUSES
    : ACTIVE_SUBSCRIPTION_STATUSES
  return allowed.includes(status)
}

export function isPastDue(status: string | null | undefined): boolean {
  return status === 'past_due'
}

export interface AppAccessProfile {
  role?: string | null
  status?: string | null
  subscription_status?: string | null
}

/**
 * Règle unique d'accès au dashboard et aux annonces : admin, OU compte
 * validé avec un abonnement en règle (past_due accepté pendant les
 * relances). Proxy, layout du dashboard et actions passent tous par ici,
 * sinon deux règles divergentes provoquent des boucles de redirection.
 */
export function canAccessApp(profile: AppAccessProfile | null | undefined): boolean {
  if (!profile) return false
  if (profile.role === 'admin') return true
  return (
    profile.status === 'validated' &&
    hasActiveSubscription(profile.subscription_status, { allowPastDue: true })
  )
}

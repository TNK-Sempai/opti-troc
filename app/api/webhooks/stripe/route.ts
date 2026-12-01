import { NextRequest, NextResponse, after } from 'next/server'
import Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError, logInfo } from '@/lib/logger'
import { notifyAdminNewUser } from '@/lib/notifications/discord'

export const runtime = 'nodejs'

type ProfileUpdate = {
  subscription_status?: string | null
  subscription_id?: string | null
  status?: string
}

/**
 * Écrit sur user_profiles et lève en cas d'échec : le catch global renvoie
 * alors 500 et Stripe rejoue l'événement. Une écriture ratée et acquittée
 * laisserait la base désynchronisée de Stripe sans aucune reprise.
 */
async function updateProfile(
  match: { column: 'id' | 'subscription_id'; value: string },
  update: ProfileUpdate,
  context: string
): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('user_profiles')
    .update({ ...update, updated_at: new Date().toISOString() })
    .eq(match.column, match.value)
    .select('id')

  if (error) {
    console.error(`[stripe-webhook.${context}] Échec écriture user_profiles`, {
      [match.column]: match.value,
      code: error.code,
      message: error.message,
      details: error.details,
      hint: error.hint,
    })
    throw new Error(`[${context}] update user_profiles failed: ${error.message}`)
  }

  // Pas une erreur (pas de rejeu) : l'événement peut précéder l'écriture du
  // subscription_id, ou concerner un abonnement inconnu. On le trace seulement.
  if (!data || data.length === 0) {
    console.error(`[stripe-webhook.${context}] Aucun profil correspondant`, {
      [match.column]: match.value,
    })
  }
}

const SUBSCRIPTION_PLANS = ['early_bird', 'mensuel', 'annuel'] as const

/** Fin d'essai Stripe (secondes Unix) en date ISO, ou null sans essai. */
function trialEndToIso(subscription: Stripe.Subscription): string | null {
  return subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null
}

/**
 * Écritures complémentaires (formule, fin d'essai, usage Early Bird).
 * Contrairement à updateProfile, ne lève jamais : un échec est tracé et le
 * traitement principal de l'événement continue normalement. Chaque écriture
 * est idempotente (même valeur, ou condition "champ vide").
 */
async function updateProfileExtras(
  match: { column: 'id' | 'subscription_id'; value: string },
  update: Record<string, unknown>,
  context: string,
  logContext: { userId?: string | null; subscriptionId?: string | null },
  guard?: { column: string; isNull: true } | { column: string; equals: string | boolean }
): Promise<void> {
  try {
    let query = supabaseAdmin
      .from('user_profiles')
      .update(update)
      .eq(match.column, match.value)

    // Condition d'écriture unique (champ encore vide, ou encore à sa valeur
    // initiale) : un rejeu de l'événement ne réécrit rien.
    if (guard && 'isNull' in guard) {
      query = query.is(guard.column, null)
    } else if (guard) {
      query = query.eq(guard.column, guard.equals)
    }

    const { error } = await query

    if (error) {
      console.error(`[stripe-webhook.${context}] Échec écriture complémentaire user_profiles`, {
        userId: logContext.userId ?? null,
        subscriptionId: logContext.subscriptionId ?? null,
        columns: Object.keys(update),
        code: error.code,
        message: error.message,
      })
    }
  } catch (err) {
    console.error(`[stripe-webhook.${context}] Exception écriture complémentaire user_profiles`, {
      userId: logContext.userId ?? null,
      subscriptionId: logContext.subscriptionId ?? null,
      columns: Object.keys(update),
      message: err instanceof Error ? err.message : String(err),
    })
  }
}

/**
 * Confirme la réservation de l'offre liée à la session. Idempotent côté SQL :
 * aucune ligne renvoyée = déjà confirmée, succès silencieux.
 * Une erreur renvoyée par l'appel lève : le webhook répond 500 et Stripe
 * renvoie l'événement (les écritures déjà faites sont idempotentes).
 */
async function confirmRedemption(
  sessionId: string,
  subscriptionId: string | null,
  logContext: { userId: string; redemptionId: string }
): Promise<void> {
  const { error } = await supabaseAdmin.rpc('confirm_redemption', {
    p_session_id: sessionId,
    p_subscription_id: subscriptionId,
  })

  if (error) {
    console.error('[stripe-webhook.checkout.session.completed] Échec confirm_redemption', {
      ...logContext,
      sessionId,
      code: error.code,
      message: error.message,
    })
    throw new Error(`[checkout.session.completed] confirm_redemption failed: ${error.message}`)
  }
}

/**
 * Depuis l'API basil (SDK 22), Invoice n'a plus de champ `subscription` :
 * l'identifiant est sous parent.subscription_details.subscription.
 */
function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const sub = invoice.parent?.subscription_details?.subscription
  if (!sub) return null
  return typeof sub === 'string' ? sub : sub.id
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    logError('stripe-webhook.constructEvent', err)
    return NextResponse.json({ error: 'Webhook signature invalid' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.metadata?.userId
        const plan = session.metadata?.plan

        if (!userId) {
          logError('stripe-webhook', 'checkout.session.completed missing userId in metadata')
          break
        }

        logInfo('stripe-webhook', `checkout.session.completed userId=${userId} plan=${plan}`)

        const subscriptionId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id ?? null

        // Statut du compte AVANT paiement. Ancien flow (incomplete /
        // awaiting_payment) : le paiement envoie le dossier en validation.
        // Nouveau flow (validated) : le compte est déjà validé, on n'y touche
        // pas. Un échec de lecture lève → 500 → rejeu.
        const { data: currentProfile, error: profileError } = await supabaseAdmin
          .from('user_profiles')
          .select('status')
          .eq('id', userId)
          .maybeSingle()

        if (profileError) {
          throw new Error(
            `[checkout.session.completed] lecture user_profiles failed: ${profileError.message}`
          )
        }

        const previousStatus = currentProfile?.status ?? null
        const movesToPending =
          previousStatus === 'awaiting_payment' || previousStatus === 'incomplete'
        const wasValidated = previousStatus === 'validated'

        if (!movesToPending && !wasValidated) {
          // pending (rejeu de l'événement), rejected, suspended, profil absent… :
          // on synchronise l'abonnement sans changer le statut du compte.
          console.error(
            '[stripe-webhook.checkout.session.completed] Statut inattendu, status conservé',
            { userId, previousStatus, sessionId: session.id }
          )
        }

        const statusUpdate: ProfileUpdate = movesToPending
          ? { status: 'pending' } // Passe en attente de validation admin
          : {}

        if (subscriptionId) {
          // Vrai statut Stripe (active, trialing, incomplete…) plutôt que
          // 'active' en dur. Un échec de lecture lève → 500 → rejeu.
          const subscription = await stripe.subscriptions.retrieve(subscriptionId)

          await updateProfile(
            { column: 'id', value: userId },
            {
              subscription_status: subscription.status,
              subscription_id: subscriptionId,
              ...statusUpdate,
            },
            'checkout.session.completed'
          )

          // Formule souscrite et fin d'essai (non bloquant).
          const knownPlan = SUBSCRIPTION_PLANS.find((p) => p === plan) ?? null
          if (!knownPlan) {
            console.error('[stripe-webhook.checkout.session.completed] Plan inconnu dans la metadata', {
              userId,
              plan,
              sessionId: session.id,
            })
          }

          await updateProfileExtras(
            { column: 'id', value: userId },
            {
              ...(knownPlan ? { subscription_plan: knownPlan } : {}),
              trial_ends_at: trialEndToIso(subscription),
            },
            'checkout.session.completed',
            { userId, subscriptionId }
          )

          // Usage Early Bird : écrit une seule fois (condition champ vide),
          // un rejeu de l'événement ne change pas la date d'origine.
          if (knownPlan === 'early_bird') {
            await updateProfileExtras(
              { column: 'id', value: userId },
              { early_bird_used_at: new Date().toISOString() },
              'checkout.session.completed',
              { userId, subscriptionId },
              { column: 'early_bird_used_at', isNull: true }
            )
          }
        } else {
          // Ne devrait pas arriver en mode 'subscription'. Le paiement est
          // confirmé : on fait avancer le compte sans inventer de statut.
          console.error(
            '[stripe-webhook.checkout.session.completed] Session sans abonnement',
            { userId, sessionId: session.id, mode: session.mode }
          )

          if (movesToPending) {
            await updateProfile(
              { column: 'id', value: userId },
              statusUpdate,
              'checkout.session.completed'
            )
          }
        }

        // Offre de lancement : confirme la réservation faite au checkout.
        // confirm_redemption ne transitionne qu'une fois (reserved vers
        // confirmed) : un rejeu de l'événement ne refait rien.
        const redemptionId = session.metadata?.redemptionId
        if (redemptionId) {
          await confirmRedemption(session.id, subscriptionId, { userId, redemptionId })

          if (plan === 'early_bird' && session.metadata?.feeWaived === 'true') {
            await updateProfileExtras(
              { column: 'id', value: userId },
              { early_bird_fee_waived: true },
              'checkout.session.completed',
              { userId, subscriptionId },
              { column: 'early_bird_fee_waived', equals: false }
            )
          }

          // Code promo utilisé (formule annuelle) : écrit une seule fois.
          const promoCodeId = session.metadata?.promoCodeId
          if (promoCodeId) {
            await updateProfileExtras(
              { column: 'id', value: userId },
              { promo_code_id: promoCodeId },
              'checkout.session.completed',
              { userId, subscriptionId },
              { column: 'promo_code_id', isNull: true }
            )
          }
        }

        logInfo(
          'stripe-webhook',
          `checkout.session.completed userId=${userId} previousStatus=${previousStatus} wasValidated=${wasValidated}`
        )

        // after() garde la latence Discord hors de la réponse à Stripe, qui
        // coupe au bout de ~10 s et rejouerait l'événement.
        after(() =>
          notifyAdminNewUser({
            userId,
            plan,
            title: wasValidated ? '💳 Nouvel abonné' : undefined,
          })
        )

        break
      }

      case 'checkout.session.expired': {
        // Session abandonnée : libère la place réservée (et la gratuité).
        // Sans réservation liée, l'appel ne fait rien. En cas d'échec on lève :
        // 500, Stripe renvoie l'événement, sinon la place resterait bloquée.
        const session = event.data.object as Stripe.Checkout.Session
        const { error } = await supabaseAdmin.rpc('release_redemption', {
          p_session_id: session.id,
        })

        if (error) {
          console.error('[stripe-webhook.checkout.session.expired] Échec release_redemption', {
            userId: session.metadata?.userId ?? null,
            sessionId: session.id,
            code: error.code,
            message: error.message,
          })
          throw new Error(`[checkout.session.expired] release_redemption failed: ${error.message}`)
        }

        logInfo('stripe-webhook', `checkout.session.expired sessionId=${session.id}`)
        break
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const userId = subscription.metadata?.userId

        if (!userId) break

        // Statut Stripe tel quel : past_due n'est plus écrasé par 'inactive'.
        await updateProfile(
          { column: 'id', value: userId },
          {
            subscription_status: subscription.status,
            subscription_id: subscription.id,
          },
          'customer.subscription.updated'
        )

        // L'essai peut être prolongé ou écourté depuis le Dashboard Stripe.
        await updateProfileExtras(
          { column: 'id', value: userId },
          { trial_ends_at: trialEndToIso(subscription) },
          'customer.subscription.updated',
          { userId, subscriptionId: subscription.id }
        )

        logInfo('stripe-webhook', `subscription.updated userId=${userId} status=${subscription.status}`)
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const userId = subscription.metadata?.userId

        if (userId) {
          await updateProfile(
            { column: 'id', value: userId },
            { subscription_status: 'inactive' },
            'customer.subscription.deleted'
          )

          logInfo('stripe-webhook', `subscription.deleted userId=${userId}`)
        } else {
          // Fallback: match by subscription_id
          await updateProfile(
            { column: 'subscription_id', value: subscription.id },
            { subscription_status: 'inactive' },
            'customer.subscription.deleted'
          )
        }
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        const subId = getInvoiceSubscriptionId(invoice)

        if (subId) {
          await updateProfile(
            { column: 'subscription_id', value: subId },
            { subscription_status: 'past_due' },
            'invoice.payment_failed'
          )

          logInfo('stripe-webhook', `invoice.payment_failed subscriptionId=${subId}`)
        }
        break
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice
        const subId = getInvoiceSubscriptionId(invoice)

        if (subId) {
          // Une relance réussie ramène l'abonnement à 'active'. On relit le
          // statut chez Stripe plutôt que d'écrire 'active' en dur : une
          // facture payée pendant un essai (frais ponctuels) laisse
          // l'abonnement en 'trialing'.
          const subscription = await stripe.subscriptions.retrieve(subId)

          await updateProfile(
            { column: 'subscription_id', value: subId },
            { subscription_status: subscription.status },
            'invoice.paid'
          )

          await updateProfileExtras(
            { column: 'subscription_id', value: subId },
            { trial_ends_at: trialEndToIso(subscription) },
            'invoice.paid',
            { userId: subscription.metadata?.userId ?? null, subscriptionId: subId }
          )

          logInfo('stripe-webhook', `invoice.paid subscriptionId=${subId} status=${subscription.status}`)
        }
        break
      }

      default:
        logInfo('stripe-webhook', `Unhandled event type: ${event.type}`)
    }
  } catch (error) {
    // console.error et non logError : ce dernier est silencieux en production
    // (lib/logger.ts), or un 500 sans trace est indébuggable côté Vercel.
    console.error(
      `[stripe-webhook.handler] event=${event.type} id=${event.id}`,
      error
    )
    // 500 → Stripe rejoue l'événement. Un échec d'écriture DB laissait sinon
    // un client débité bloqué en 'awaiting_payment' sans aucune reprise.
    return NextResponse.json(
      { error: 'Webhook handler failed', eventId: event.id },
      { status: 500 }
    )
  }

  return NextResponse.json({ received: true })
}

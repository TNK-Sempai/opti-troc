import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { metaContextToMetadata, metaRequestContext, safeEventId } from '@/lib/meta-capi'
import { stripe } from '@/lib/stripe'
import { rateLimit, getClientIp, tooManyRequestsMessage } from '@/lib/rate-limit'
import { hasActiveSubscription } from '@/lib/subscription'
import { EARLY_BIRD_TRIAL_DAYS, getEarlyBirdChargeDateLabel } from '@/lib/launch-offer'
import {
  ANNUAL_PRICE_EUROS,
  computeFirstYearPrice,
  formatEuros,
  formatPercent,
  normalizePromoCode,
} from '@/lib/pricing'

/**
 * Tarifs envoyés à Stripe par plan, dans l'ordre des line_items.
 * Early Bird = abonnement annuel (avec essai, voir EARLY_BIRD_TRIAL_DAYS)
 * + tarif ponctuel de 3 euros payé immédiatement sur la première facture.
 */
const PLAN_PRICES: Record<string, (string | undefined)[]> = {
  early_bird: [process.env.STRIPE_PRICE_ANNUEL, process.env.STRIPE_PRICE_EARLY_BIRD_FEE],
  mensuel: [process.env.STRIPE_PRICE_MENSUEL],
  annuel: [process.env.STRIPE_PRICE_ANNUEL],
}

/** Statuts de compte autorisés à ouvrir une session de paiement. */
const CHECKOUT_ALLOWED_STATUSES: readonly string[] = ['incomplete', 'awaiting_payment', 'validated']

/**
 * Durée de vie de la session Stripe (borne aussi la réservation).
 * Stripe exige au moins 30 minutes après la création de la session : une
 * minute de marge évite un refus dû à la latence entre ce calcul et l'appel.
 */
const CHECKOUT_SESSION_TTL_SECONDS = 31 * 60

function isConfiguredPrice(priceId: string | undefined): priceId is string {
  return !!priceId && !priceId.startsWith('price_REPLACE')
}

const LOG_CONTEXT = '[POST /api/stripe/create-checkout-session]'

type OfferKind = 'early_bird' | 'promo'

/** Erreurs levées par reserve_early_bird et leur réponse HTTP. */
const EARLY_BIRD_ERRORS: Record<string, { status: number; message: string }> = {
  OFFER_FULL: { status: 409, message: "L'offre de lancement n'est plus disponible" },
  EARLY_BIRD_ALREADY_USED: {
    status: 409,
    message: "Votre compte a déjà bénéficié de l'offre de lancement",
  },
  VAT_ALREADY_USED: { status: 409, message: "Ce numéro de TVA a déjà bénéficié d'une offre" },
  VAT_REQUIRED: {
    status: 400,
    message: "Un numéro de TVA est nécessaire pour l'offre de lancement",
  },
}

/** Erreurs levées par reserve_promo_code et leur réponse HTTP. */
const PROMO_ERRORS: Record<string, { status: number; message: string }> = {
  PROMO_INVALID: { status: 400, message: 'Code invalide ou indisponible' },
  VAT_ALREADY_USED: { status: 409, message: "Ce numéro de TVA a déjà bénéficié d'une offre" },
  VAT_REQUIRED: {
    status: 400,
    message: 'Un numéro de TVA est nécessaire pour utiliser un code promo',
  },
}

const ERRORS_BY_KIND: Record<OfferKind, Record<string, { status: number; message: string }>> = {
  early_bird: EARLY_BIRD_ERRORS,
  promo: PROMO_ERRORS,
}

/**
 * Trace chaque refus : sans ça, un utilisateur bloqué avant Stripe ne laisse
 * aucune trace en production (logError y est silencieux).
 */
function logRejection(
  status: number,
  reason: string,
  ctx: { userId?: string | null; plan?: string | null; ip?: string }
) {
  console.error(`${LOG_CONTEXT} Refus ${status}`, {
    status,
    reason,
    userId: ctx.userId ?? null,
    plan: ctx.plan ?? null,
    ip: ctx.ip,
  })
}

/** Réservation d'une offre (place de lancement ou usage de code promo). */
type Reservation =
  | { kind: 'early_bird'; redemptionId: string; feeWaived: boolean }
  | {
      kind: 'promo'
      redemptionId: string
      promoCodeId: string
      stripeCouponId: string
      percentOff: number
    }

type ReservationResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; code: string; message: string }

/** Traduit une erreur SQL de réservation en code connu pour ce type. */
function toReservationError(kind: OfferKind, message: string | undefined): ReservationResult {
  const code = Object.keys(ERRORS_BY_KIND[kind]).find((c) => message?.includes(c))
  return { ok: false, code: code ?? 'UNKNOWN', message: message ?? 'erreur inconnue' }
}

/** PostgREST renvoie un tableau d'une ligne pour une fonction RETURNS TABLE. */
function firstRow<T>(data: unknown): T | null {
  return ((Array.isArray(data) ? data[0] : data) as T | undefined) ?? null
}

async function reserveEarlyBird(userId: string, vat: string | null): Promise<ReservationResult> {
  const { data, error } = await supabaseAdmin.rpc('reserve_early_bird', {
    p_user_id: userId,
    p_vat: vat,
  })

  if (error) return toReservationError('early_bird', error.message)

  const row = firstRow<{ redemption_id?: string; fee_waived?: boolean }>(data)
  if (!row?.redemption_id) {
    return { ok: false, code: 'UNKNOWN', message: 'reserve_early_bird sans redemption_id' }
  }

  return {
    ok: true,
    reservation: {
      kind: 'early_bird',
      redemptionId: row.redemption_id,
      feeWaived: row.fee_waived === true,
    },
  }
}

async function reservePromoCode(
  userId: string,
  vat: string | null,
  code: string
): Promise<ReservationResult> {
  const { data, error } = await supabaseAdmin.rpc('reserve_promo_code', {
    p_user_id: userId,
    p_vat: vat,
    p_code: code,
  })

  if (error) return toReservationError('promo', error.message)

  const row = firstRow<{
    redemption_id?: string
    promo_code_id?: string
    stripe_coupon_id?: string
    percent_off?: number | string
  }>(data)

  const percentOff = Number(row?.percent_off)
  if (
    !row?.redemption_id ||
    !row.promo_code_id ||
    !row.stripe_coupon_id ||
    !Number.isFinite(percentOff)
  ) {
    // Réservation faite mais inutilisable : on la rend tout de suite.
    if (row?.redemption_id) {
      await releaseRedemption(row.redemption_id, userId, 'reponse_reserve_promo_incomplete')
    }
    return { ok: false, code: 'UNKNOWN', message: 'reserve_promo_code : réponse incomplète' }
  }

  return {
    ok: true,
    reservation: {
      kind: 'promo',
      redemptionId: row.redemption_id,
      promoCodeId: row.promo_code_id,
      stripeCouponId: row.stripe_coupon_id,
      percentOff,
    },
  }
}

/** Libère une réservation. Ne lève pas : l'échec est tracé. */
async function releaseRedemption(redemptionId: string, userId: string, reason: string) {
  const { error } = await supabaseAdmin.rpc('release_redemption', {
    p_redemption_id: redemptionId,
  })
  if (error) {
    console.error(`${LOG_CONTEXT} Échec release_redemption`, {
      userId,
      redemptionId,
      reason,
      code: error.code,
      message: error.message,
    })
  }
}

/**
 * Client Stripe introuvable (supprimé dans le Dashboard, ou créé dans un
 * autre mode test/live) : Stripe répond resource_missing sur le paramètre
 * customer.
 */
function isMissingCustomerError(err: unknown): boolean {
  const e = err as { code?: string; param?: string; message?: string }
  return (
    e?.code === 'resource_missing' &&
    (e.param === 'customer' || /customer/i.test(e.message ?? ''))
  )
}

/**
 * Crée un nouveau client Stripe et l'enregistre sur le profil. Un échec
 * d'écriture est tracé mais ne bloque pas : la session utilisera quand même
 * le nouveau client.
 */
async function replaceStripeCustomer(
  user: { id: string; email?: string | null },
  previousCustomerId: string
): Promise<string> {
  const customer = await stripe.customers.create({
    email: user.email ?? undefined,
    metadata: { userId: user.id },
  })

  const { error } = await supabaseAdmin
    .from('user_profiles')
    .update({ stripe_customer_id: customer.id })
    .eq('id', user.id)

  if (error) {
    console.error(`${LOG_CONTEXT} Nouveau client Stripe non enregistré sur le profil`, {
      userId: user.id,
      previousCustomerId,
      newCustomerId: customer.id,
      code: error.code,
      message: error.message,
    })
  } else {
    console.error(`${LOG_CONTEXT} Client Stripe introuvable, remplacé`, {
      userId: user.id,
      previousCustomerId,
      newCustomerId: customer.id,
    })
  }

  return customer.id
}

/** Une réservation sans session plus récente est une requête encore en cours. */
const IN_FLIGHT_RESERVATION_MS = 60 * 1000

/**
 * Double clic, retour arrière ou changement de formule : une réservation
 * précédente de cet utilisateur (offre de lancement ou code, une seule
 * offre par n° de TVA) bloque la nouvelle. Renvoie :
 * - 'in_progress' si une réservation sans session date de moins d'une
 *   minute (la requête précédente est sans doute encore en cours),
 * - 'paid' si une session précédente est déjà payée (ne rien libérer),
 * - 'released' si au moins une réservation a été libérée (on peut réessayer),
 * - 'none' s'il n'y avait rien à libérer (le n° de TVA est pris par un autre).
 */
async function releaseOwnPendingReservations(
  userId: string
): Promise<'released' | 'none' | 'paid' | 'in_progress'> {
  const { data: rows, error } = await supabaseAdmin
    .from('offer_redemptions')
    .select('id, checkout_session_id, reserved_at')
    .eq('user_id', userId)
    .eq('status', 'reserved')

  if (error) {
    console.error(`${LOG_CONTEXT} Lecture des réservations en cours impossible`, {
      userId,
      code: error.code,
      message: error.message,
    })
    return 'none'
  }

  const pending = rows ?? []

  // Réservation sans session de moins d'une minute : on ne la touche pas.
  const inFlight = pending.some(
    (row) =>
      !row.checkout_session_id &&
      Date.now() - new Date(row.reserved_at as string).getTime() < IN_FLIGHT_RESERVATION_MS
  )
  if (inFlight) return 'in_progress'

  let released = false

  for (const row of pending) {
    const sessionId = row.checkout_session_id as string | null

    // Sans session (création ou rattachement interrompu, plus d'une minute) :
    // aucune session Stripe ouverte à expirer, on libère directement.
    if (!sessionId) {
      await releaseRedemption(row.id as string, userId, 'reservation_sans_session')
      released = true
      continue
    }

    try {
      await stripe.checkout.sessions.expire(sessionId)
    } catch (err) {
      // Expiration refusée : la session est soit déjà expirée (on peut
      // libérer), soit déjà payée (le webhook va confirmer, ne rien libérer).
      const session = await stripe.checkout.sessions.retrieve(sessionId).catch(() => null)
      if (session?.status === 'complete') return 'paid'
      if (session?.status !== 'expired') {
        console.error(`${LOG_CONTEXT} Expiration de session impossible`, {
          userId,
          sessionId,
          message: err instanceof Error ? err.message : String(err),
        })
        continue
      }
    }

    await releaseRedemption(row.id as string, userId, 'session_precedente_expiree')
    released = true
  }

  return released ? 'released' : 'none'
}

/**
 * Réserve une offre avec la logique commune aux deux types : en cas de
 * VAT_ALREADY_USED, libère ses propres réservations en cours puis réessaie
 * une seule fois. Renvoie la réservation, ou la réponse HTTP de refus.
 */
async function reserveOffer(
  kind: OfferKind,
  reserve: () => Promise<ReservationResult>,
  ctx: { userId: string; plan: string }
): Promise<{ reservation: Reservation } | { response: NextResponse }> {
  let result = await reserve()

  if (!result.ok && result.code === 'VAT_ALREADY_USED') {
    const previous = await releaseOwnPendingReservations(ctx.userId)

    if (previous === 'paid') {
      logRejection(409, 'paiement_deja_enregistre', ctx)
      return {
        response: NextResponse.json(
          {
            error: 'Votre paiement est déjà enregistré. Il sera confirmé dans quelques instants.',
            code: 'PAYMENT_IN_PROGRESS',
          },
          { status: 409 }
        ),
      }
    }

    if (previous === 'in_progress') {
      logRejection(409, 'reservation_en_cours', ctx)
      return {
        response: NextResponse.json(
          {
            error: 'Une demande est déjà en cours, réessayez dans un instant',
            code: 'REQUEST_IN_PROGRESS',
          },
          { status: 409 }
        ),
      }
    }

    if (previous === 'released') {
      result = await reserve()
    }
  }

  if (result.ok) return { reservation: result.reservation }

  const known = ERRORS_BY_KIND[kind][result.code]
  if (known) {
    logRejection(known.status, `reservation_${kind}:${result.code}`, ctx)
    return {
      response: NextResponse.json(
        { error: known.message, code: result.code },
        { status: known.status }
      ),
    }
  }

  console.error(`${LOG_CONTEXT} Échec de réservation (${kind})`, {
    userId: ctx.userId,
    message: result.message,
  })
  return {
    response: NextResponse.json(
      { error: 'Erreur lors de la réservation de votre offre. Réessayez.', code: 'RESERVATION_ERROR' },
      { status: 500 }
    ),
  }
}

export async function POST(req: NextRequest) {
  let userId: string | null = null
  let plan: string | null = null

  try {
    // 6 sessions / 10 min : créer une session Stripe est coûteux et une
    // rafale produit des abonnements en double. Assez large pour un double
    // clic ou une nouvelle tentative après FREE_GONE.
    const ip = getClientIp(req.headers)
    const limit = rateLimit(`checkout:${ip}`, 6, 10 * 60 * 1000)

    if (!limit.success) {
      logRejection(429, 'rate_limit', { ip })
      return NextResponse.json(
        { error: tooManyRequestsMessage(limit.retryAfterSeconds) },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      logRejection(401, 'non_authentifie', { ip })
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }

    userId = user.id

    const body = await req.json()
    plan = body.plan
    const expectFeeWaived = body.expectFeeWaived === true
    const promoCode =
      typeof body.promoCode === 'string' ? normalizePromoCode(body.promoCode.trim()) : ''

    if (!plan || !['early_bird', 'mensuel', 'annuel'].includes(plan)) {
      logRejection(400, 'plan_invalide', { userId, plan })
      return NextResponse.json({ error: 'Plan invalide' }, { status: 400 })
    }

    // Un code ne s'applique qu'à l'annuel, et jamais avec l'offre de lancement.
    if (promoCode && plan === 'early_bird') {
      logRejection(400, 'promo_non_cumulable', { userId, plan })
      return NextResponse.json(
        {
          error: "Un code promo ne se cumule pas avec l'offre de lancement",
          code: 'PROMO_NOT_COMBINABLE',
        },
        { status: 400 }
      )
    }

    if (promoCode && plan === 'mensuel') {
      logRejection(400, 'promo_annuel_seulement', { userId, plan })
      return NextResponse.json(
        {
          error: "Ce code s'applique uniquement à la formule annuelle",
          code: 'PROMO_ANNUAL_ONLY',
        },
        { status: 400 }
      )
    }

    const priceIds = PLAN_PRICES[plan]
    if (!priceIds.every(isConfiguredPrice)) {
      logRejection(500, 'price_id_manquant', { userId, plan })
      return NextResponse.json(
        { error: 'Configuration du plan manquante. Contactez le support.' },
        { status: 500 }
      )
    }

    // Vérifier le statut et les infos du profil
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .select('status, subscription_status, vat_number, stripe_customer_id')
      .eq('id', user.id)
      .single()

    // incomplete / awaiting_payment : ancien flow (paiement avant validation).
    // validated : nouveau flow (paiement après validation admin).
    if (!profile || !CHECKOUT_ALLOWED_STATUSES.includes(profile.status)) {
      logRejection(403, profile ? `statut_invalide:${profile.status}` : 'profil_introuvable', {
        userId,
        plan,
      })
      if (profileError) {
        console.error(`${LOG_CONTEXT} Lecture du profil échouée`, {
          userId,
          code: profileError.code,
          message: profileError.message,
        })
      }
      return NextResponse.json(
        { error: 'Statut invalide pour le paiement' },
        { status: 403 }
      )
    }

    // Un abonnement existant interdit d'en créer un second : le contrôle de
    // `status` ci-dessus ne suffit pas, il reste à 'awaiting_payment' tant que
    // le webhook n'a pas basculé le compte.
    // active et trialing ici, past_due juste en dessous (message dédié) :
    // les trois refusent un second abonnement.
    if (hasActiveSubscription(profile.subscription_status)) {
      logRejection(400, 'abonnement_deja_actif', { userId, plan })
      return NextResponse.json(
        { error: 'Vous avez déjà un abonnement actif.' },
        { status: 400 }
      )
    }

    if (profile.subscription_status === 'past_due') {
      logRejection(400, 'abonnement_past_due', { userId, plan })
      return NextResponse.json(
        {
          error:
            'Un problème de paiement existe sur votre abonnement. Gérez-le depuis votre profil.',
        },
        { status: 400 }
      )
    }

    // Créer ou réutiliser le Stripe Customer
    let customerId = profile.stripe_customer_id

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { userId: user.id },
      })
      customerId = customer.id

      await supabaseAdmin
        .from('user_profiles')
        .update({ stripe_customer_id: customerId })
        .eq('id', user.id)
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const isEarlyBird = plan === 'early_bird'
    const vat = profile.vat_number ?? null
    const ctx = { userId: user.id, plan }

    // Réservation atomique avant la création de la session : place de
    // lancement (offre de lancement) ou usage de code (annuel avec code).
    // Plafonds et usage unique par n° de TVA sont garantis par la base.
    let reservation: Reservation | null = null

    if (isEarlyBird) {
      const reserved = await reserveOffer('early_bird', () => reserveEarlyBird(user.id, vat), ctx)
      if ('response' in reserved) return reserved.response
      reservation = reserved.reservation
    } else if (plan === 'annuel' && promoCode) {
      const reserved = await reserveOffer(
        'promo',
        () => reservePromoCode(user.id, vat, promoCode),
        ctx
      )
      if ('response' in reserved) return reserved.response
      reservation = reserved.reservation
    }

    if (reservation?.kind === 'early_bird') {
      // La page promettait la gratuité mais la dernière vient d'être prise :
      // on ne facture pas 3 euros sans que l'utilisateur l'ait vu.
      if (expectFeeWaived && !reservation.feeWaived) {
        await releaseRedemption(reservation.redemptionId, user.id, 'free_gone')
        logRejection(409, 'free_gone', { userId, plan })
        return NextResponse.json(
          {
            error: "Les 50 gratuités viennent d'être attribuées. L'offre reste à 3 euros.",
            code: 'FREE_GONE',
          },
          { status: 409 }
        )
      }

      if (reservation.feeWaived && !process.env.STRIPE_COUPON_EARLY_BIRD_FREE) {
        await releaseRedemption(reservation.redemptionId, user.id, 'coupon_manquant')
        console.error(`${LOG_CONTEXT} STRIPE_COUPON_EARLY_BIRD_FREE non définie`, { userId, plan })
        return NextResponse.json(
          { error: 'Configuration de l\'offre manquante. Contactez le support.', code: 'CONFIG_ERROR' },
          { status: 500 }
        )
      }
    }

    // Metadata identique sur la session et sur l'abonnement.
    const metadata: Record<string, string> = { userId: user.id, plan }
    if (reservation) metadata.redemptionId = reservation.redemptionId
    if (reservation?.kind === 'early_bird') {
      metadata.feeWaived = reservation.feeWaived ? 'true' : 'false'
    }
    if (reservation?.kind === 'promo') metadata.promoCodeId = reservation.promoCodeId

    // Meta Conversions API (bloc 15) : event_id de purchase et contexte du
    // navigateur, transmis au webhook par la session seulement (pas par
    // l'abonnement). Rien sans configuration ni accord Publicité.
    const metaCtx = await metaRequestContext('Subscribe')
    const sessionMetadata = metaCtx
      ? { ...metadata, ...metaContextToMetadata(metaCtx, safeEventId(body.eventId)) }
      : metadata

    // Coupon à appliquer, le cas échéant. Stripe refuse discounts et
    // allow_promotion_codes ensemble, d'où l'un ou l'autre plus bas.
    let couponId: string | null = null
    let submitMessage: string | null = null

    if (reservation?.kind === 'early_bird') {
      couponId = reservation.feeWaived
        ? (process.env.STRIPE_COUPON_EARLY_BIRD_FREE as string)
        : null
      submitMessage = reservation.feeWaived
        ? `Aucun montant débité aujourd'hui. Sans résiliation avant le ${getEarlyBirdChargeDateLabel()}, 129 euros seront prélevés à cette date, puis chaque année.`
        : "3 euros débités aujourd'hui. Après 90 jours d'essai, 129 euros seront prélevés chaque année, sauf résiliation."
    } else if (reservation?.kind === 'promo') {
      couponId = reservation.stripeCouponId
      submitMessage = `Code promo appliqué : ${formatPercent(reservation.percentOff)} % de réduction sur la première année. ${formatEuros(computeFirstYearPrice(reservation.percentOff))} euros aujourd'hui, puis ${ANNUAL_PRICE_EUROS} euros par an. Renouvellement automatique, résiliable à tout moment.`
    }

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      customer: customerId,
      line_items: priceIds.map((price) => ({ price, quantity: 1 })),
      mode: 'subscription',
      success_url: `${appUrl}/inscription/succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/inscription/annule`,
      metadata: sessionMetadata,
      subscription_data: {
        metadata,
        // Essai uniquement pour l'offre de lancement, jamais avec un code.
        ...(isEarlyBird ? { trial_period_days: EARLY_BIRD_TRIAL_DAYS } : {}),
      },
      // Carte enregistrée même quand rien n'est dû aujourd'hui : elle sert
      // au prélèvement de 129 euros à la fin de l'essai.
      ...(isEarlyBird ? { payment_method_collection: 'always' as const } : {}),
      // Session à durée bornée dès qu'une réservation est en jeu.
      ...(reservation
        ? { expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_SESSION_TTL_SECONDS }
        : {}),
      ...(submitMessage ? { custom_text: { submit: { message: submitMessage } } } : {}),
      // Aucun code promo saisissable chez Stripe : les codes passent par
      // notre serveur.
      ...(couponId ? { discounts: [{ coupon: couponId }] } : { allow_promotion_codes: false }),
    }

    // La réservation éventuelle est faite une seule fois, avant : la
    // nouvelle tentative après remplacement du client la réutilise telle
    // quelle (ni doublée, ni perdue). Elle n'est libérée que si la création
    // échoue définitivement.
    let session: Stripe.Checkout.Session
    try {
      try {
        session = await stripe.checkout.sessions.create(sessionParams)
      } catch (err) {
        if (!isMissingCustomerError(err)) throw err

        // Client supprimé chez Stripe : nouveau client, une seule relance.
        const newCustomerId = await replaceStripeCustomer(user, customerId as string)
        session = await stripe.checkout.sessions.create({
          ...sessionParams,
          customer: newCustomerId,
        })
      }
    } catch (err) {
      if (reservation) {
        await releaseRedemption(reservation.redemptionId, user.id, 'creation_session_echouee')
      }
      throw err
    }

    if (reservation) {
      const { error: attachError } = await supabaseAdmin.rpc('attach_checkout_session', {
        p_redemption_id: reservation.redemptionId,
        p_session_id: session.id,
      })
      // Bloquant : sans ce lien, le webhook ne pourrait ni confirmer ni
      // libérer la réservation. Aucune session valide ne doit rester ouverte.
      if (attachError) {
        console.error(`${LOG_CONTEXT} Échec attach_checkout_session`, {
          userId,
          redemptionId: reservation.redemptionId,
          sessionId: session.id,
          code: attachError.code,
          message: attachError.message,
        })

        try {
          await stripe.checkout.sessions.expire(session.id)
        } catch (expireErr) {
          console.error(`${LOG_CONTEXT} Expiration de la session impossible après échec du rattachement`, {
            userId,
            redemptionId: reservation.redemptionId,
            sessionId: session.id,
            message: expireErr instanceof Error ? expireErr.message : String(expireErr),
          })
        }

        await releaseRedemption(reservation.redemptionId, user.id, 'attach_echoue')

        return NextResponse.json(
          { error: 'Une erreur est survenue, veuillez réessayer', code: 'ATTACH_FAILED' },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({ url: session.url })
  } catch (error) {
    // console.error et non logError : ce dernier est silencieux en production.
    const err = error as { type?: string; code?: string; statusCode?: number; message?: string }
    console.error(`${LOG_CONTEXT} Exception (500)`, {
      status: 500,
      reason: 'exception',
      userId,
      plan,
      stripeType: err?.type,
      stripeCode: err?.code,
      stripeStatus: err?.statusCode,
      message: err?.message ?? String(error),
    })
    return NextResponse.json(
      { error: 'Erreur lors de la création de la session de paiement' },
      { status: 500 }
    )
  }
}

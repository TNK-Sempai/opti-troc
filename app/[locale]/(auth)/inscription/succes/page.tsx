import { Link } from '@/i18n/navigation'
import { localeRedirect } from '@/i18n/server'
import { createClient } from '@/lib/supabase/server'
import { PurchaseTracker } from '@/components/auth/PurchaseTracker'
import { ANNUAL_PRICE_EUROS, EARLY_BIRD_FEE_EUROS, MONTHLY_PRICE_EUROS } from '@/lib/pricing'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { canAccessApp, hasActiveSubscription } from '@/lib/subscription'
import { getCopy } from '@/i18n/server'
import { AuthIcon, ReturnShell } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'

export const dynamic = 'force-dynamic'

/** Nouvelle vérification toutes les 2 s, 10 fois au plus (20 s). */
const POLL_INTERVAL_SECONDS = 2
const MAX_ATTEMPTS = 10

export default async function InscriptionSuccesPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; attempt?: string }>
}) {
  const { session_id: sessionId, attempt: attemptParam } = await searchParams
  const { authCommon, checkoutReturnCopy: c } = await getCopy('auth')

  // Sans session_id, la page n'a pas été atteinte depuis un retour Stripe :
  // on ne confirme rien. L'activation réelle du compte reste faite par le
  // webhook (app/api/webhooks/stripe/route.ts), seule source de vérité.
  if (!sessionId) {
    return localeRedirect('/inscription/plans')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return localeRedirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, role, subscription_status, subscription_plan, early_bird_fee_waived')
    .eq('id', user.id)
    .single()

  // Abonnement écrit par le webhook (active, trialing ou past_due).
  const isRecorded = hasActiveSubscription(profile?.subscription_status, { allowPastDue: true })

  if (!isRecorded) {
    const attempt = Math.max(0, Number.parseInt(attemptParam ?? '0', 10) || 0)

    // 20 s sans webhook : on rend la main. Le dashboard (proxy + layout)
    // redirige ensuite selon l'état réel du compte.
    if (attempt >= MAX_ATTEMPTS) {
      return localeRedirect('/dashboard')
    }

    // Rafraîchissement sans JavaScript : la page se recharge et relit le
    // profil, avec un compteur de tentatives dans l'URL.
    const nextUrl = `/inscription/succes?session_id=${encodeURIComponent(sessionId)}&attempt=${attempt + 1}`

    return (
      <ReturnShell>
        <meta httpEquiv="refresh" content={`${POLL_INTERVAL_SECONDS};url=${nextUrl}`} />
        <span className={a.returnIcon}>
          <AuthIcon name="loader" className={a.spin} />
        </span>
        <h1 className={a.title}>{c.waiting.title}</h1>
        <p className={`${a.lead} ${a.leadFlush}`} role="status">
          {c.waiting.text}
        </p>
      </ReturnShell>
    )
  }

  // Mesure (bloc 14) : montant réglé à la souscription, d'après la formule
  // (lib/pricing.ts). Offre de lancement : 3 €, ou 0 € quand ils sont offerts.
  const plan = profile?.subscription_plan ?? 'inconnu'
  const paid =
    plan === 'annuel'
      ? ANNUAL_PRICE_EUROS
      : plan === 'mensuel'
        ? MONTHLY_PRICE_EUROS
        : plan === 'early_bird'
          ? profile?.early_bird_fee_waived
            ? 0
            : EARLY_BIRD_FEE_EUROS
          : 0
  const purchase = <PurchaseTracker transactionId={sessionId} value={paid} />

  // Nouveau flow : compte validé, l'accès est ouvert dès maintenant.
  if (canAccessApp(profile)) {
    return (
      <ReturnShell>
        <span className={a.returnIcon}>
          <AuthIcon name="check" />
        </span>
        {purchase}
        <h1 className={a.title}>{c.confirmed.title}</h1>
        <p className={`${a.lead} ${a.leadFlush}`}>{c.confirmed.textOpen}</p>
        <div className={`${shop.panel} ${a.messageItem}`}>
          <AuthIcon name="mail" />
          <span>
            <b>{c.confirmed.emailTitle}</b>
            <span>{c.confirmed.emailText}</span>
          </span>
        </div>
        <div className={a.returnActions}>
          <Link href="/dashboard" className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}>
            {c.confirmed.toDashboard}
            <AuthIcon name="chevronRight" small />
          </Link>
          <Link href="/" className={`${shop.link} ${a.smallLink} ${a.center}`}>
            {authCommon.toHome}
          </Link>
        </div>
      </ReturnShell>
    )
  }

  // Ancien flow (paiement avant validation) : dossier en attente de validation.
  return (
    <ReturnShell>
      <span className={a.returnIcon}>
        <AuthIcon name="check" />
      </span>
      {purchase}
      <h1 className={a.title}>{c.confirmed.title}</h1>
      <p className={`${a.lead} ${a.leadFlush}`}>{c.confirmed.textPending}</p>
      <div className={`${shop.panel} ${a.messageItem}`}>
        <AuthIcon name="clock" />
        <span>
          <b>{c.confirmed.reviewTitle}</b>
          <span>{c.confirmed.reviewText}</span>
        </span>
      </div>
      <div className={`${shop.panel} ${a.messageItem}`}>
        <AuthIcon name="mail" />
        <span>
          <b>{c.confirmed.emailTitle}</b>
          <span>{c.confirmed.emailText}</span>
        </span>
      </div>
      <div className={a.returnActions}>
        <Link href="/onboarding/pending" className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}>
          {c.confirmed.toPending}
          <AuthIcon name="chevronRight" small />
        </Link>
        <Link href="/" className={`${shop.link} ${a.smallLink} ${a.center}`}>
          {authCommon.toHome}
        </Link>
      </div>
    </ReturnShell>
  )
}

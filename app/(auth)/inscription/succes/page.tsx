import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CheckCircle2, Clock, Mail, ArrowRight, Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { canAccessApp, hasActiveSubscription } from '@/lib/subscription'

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

  // Sans session_id, la page n'a pas été atteinte depuis un retour Stripe :
  // on ne confirme rien. L'activation réelle du compte reste faite par le
  // webhook (app/api/webhooks/stripe/route.ts), seule source de vérité.
  if (!sessionId) {
    redirect('/inscription/plans')
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, role, subscription_status')
    .eq('id', user.id)
    .single()

  // Abonnement écrit par le webhook (active, trialing ou past_due).
  const isRecorded = hasActiveSubscription(profile?.subscription_status, { allowPastDue: true })

  if (!isRecorded) {
    const attempt = Math.max(0, Number.parseInt(attemptParam ?? '0', 10) || 0)

    // 20 s sans webhook : on rend la main. Le dashboard (proxy + layout)
    // redirige ensuite selon l'état réel du compte.
    if (attempt >= MAX_ATTEMPTS) {
      redirect('/dashboard')
    }

    // Rafraîchissement sans JavaScript : la page se recharge et relit le
    // profil, avec un compteur de tentatives dans l'URL.
    const nextUrl = `/inscription/succes?session_id=${encodeURIComponent(sessionId)}&attempt=${attempt + 1}`

    return (
      <div className="min-h-screen bg-dust-grey flex items-center justify-center p-4">
        <meta httpEquiv="refresh" content={`${POLL_INTERVAL_SECONDS};url=${nextUrl}`} />
        <Card className="max-w-md w-full border-t-4 border-t-gold shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-gold/10 rounded-full flex items-center justify-center mb-4">
              <Loader2 className="w-10 h-10 text-gold animate-spin" />
            </div>
            <CardTitle className="text-2xl text-charcoal">Paiement en cours de confirmation</CardTitle>
            <CardDescription className="text-base mt-1">
              Nous attendons la confirmation de Stripe. Cette page se met à jour automatiquement.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  // Nouveau flow : compte validé, l'accès est ouvert dès maintenant.
  if (canAccessApp(profile)) {
    return (
      <div className="min-h-screen bg-dust-grey flex items-center justify-center p-4">
        <Card className="max-w-md w-full border-t-4 border-t-fern shadow-xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 bg-fern/10 rounded-full flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-fern" />
            </div>
            <CardTitle className="text-2xl text-charcoal">Paiement confirmé !</CardTitle>
            <CardDescription className="text-base mt-1">
              Votre abonnement est enregistré et votre accès à Opti-Troc est ouvert.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-4">
            <div className="flex gap-3 p-4 bg-pine-teal/5 rounded-xl border border-pine-teal/20">
              <Mail className="w-5 h-5 text-pine-teal flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-charcoal">Email de confirmation</p>
                <p className="text-sm text-dark-grey mt-0.5">
                  Un récapitulatif de votre abonnement a été envoyé par Stripe à votre adresse email.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button asChild className="w-full bg-pine-teal hover:bg-hunter-green text-white border-0">
                <Link href="/dashboard">
                  Accéder à mon tableau de bord
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
              <Button asChild variant="ghost" className="w-full text-medium-grey">
                <Link href="/">Retour à l&apos;accueil</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Ancien flow (paiement avant validation) : dossier en attente de validation.
  return (
    <div className="min-h-screen bg-dust-grey flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-t-4 border-t-fern shadow-xl">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 bg-fern/10 rounded-full flex items-center justify-center mb-4">
            <CheckCircle2 className="w-10 h-10 text-fern" />
          </div>
          <CardTitle className="text-2xl text-charcoal">Paiement confirmé !</CardTitle>
          <CardDescription className="text-base mt-1">
            Votre abonnement est enregistré. Votre dossier est maintenant en cours de validation.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pt-4">
          <div className="flex gap-3 p-4 bg-amber-50 rounded-xl border border-amber-200">
            <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm text-charcoal">Validation en cours</p>
              <p className="text-sm text-dark-grey mt-0.5">
                Notre équipe examine votre dossier. Vous recevrez une réponse sous 24 à 48 h.
              </p>
            </div>
          </div>

          <div className="flex gap-3 p-4 bg-pine-teal/5 rounded-xl border border-pine-teal/20">
            <Mail className="w-5 h-5 text-pine-teal flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm text-charcoal">Email de confirmation</p>
              <p className="text-sm text-dark-grey mt-0.5">
                Un récapitulatif de votre abonnement a été envoyé par Stripe à votre adresse email.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <Button asChild className="w-full bg-pine-teal hover:bg-hunter-green text-white border-0">
              <Link href="/onboarding/pending">
                Suivre ma validation
                <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
            <Button asChild variant="ghost" className="w-full text-medium-grey">
              <Link href="/">Retour à l&apos;accueil</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

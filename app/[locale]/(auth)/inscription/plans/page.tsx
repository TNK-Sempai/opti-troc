import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { currentLocale, getCopy, localeRedirect } from '@/i18n/server'
import { PlanSelectionClient } from './PlanSelectionClient'
import { hasActiveSubscription } from '@/lib/subscription'
import { getLaunchOfferStatus, getEarlyBirdChargeDateLabel } from '@/lib/launch-offer'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { plansCopy } = await getCopy('auth')
  return { title: plansCopy.metaTitle }
}

export default async function PlansPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return localeRedirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, subscription_status, vat_number')
    .eq('id', user.id)
    .single()

  if (!profile) return localeRedirect('/login')

  // Mêmes statuts que le checkout : incomplete / awaiting_payment (ancien
  // flow, paiement avant validation) et validated (paiement après validation).
  // Les autres (pending, rejected, suspended…) sont renvoyés vers /dashboard,
  // dont le layout les redirige vers leur page dédiée.
  if (!['incomplete', 'awaiting_payment', 'validated'].includes(profile.status)) {
    return localeRedirect('/dashboard')
  }

  // Compte validé déjà abonné : rien à choisir ici.
  if (profile.status === 'validated' && hasActiveSubscription(profile.subscription_status)) {
    return localeRedirect('/dashboard')
  }

  const offer = await getLaunchOfferStatus({ userId: user.id, vat: profile.vat_number })

  return (
    <PlanSelectionClient
      offer={{
        available: offer.available,
        placesLeft: offer.placesLeft,
        feeWaived: offer.feeWaived,
        freeLeft: offer.freeLeft,
      }}
      // Calculée côté serveur : même date que le message de la page Stripe.
      chargeDateLabel={getEarlyBirdChargeDateLabel(new Date(), await currentLocale())}
      // Pastille "Dossier validé" : seulement pour un dossier réellement validé
      // (les comptes de l'ancien parcours arrivent ici avant la validation).
      validated={profile.status === 'validated'}
    />
  )
}

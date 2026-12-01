import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { PlanSelectionClient } from './PlanSelectionClient'
import { hasActiveSubscription } from '@/lib/subscription'
import { getLaunchOfferStatus, getEarlyBirdChargeDateLabel } from '@/lib/launch-offer'

export const dynamic = 'force-dynamic'

export default async function PlansPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, subscription_status, vat_number, first_name, company_name')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')

  // Mêmes statuts que le checkout : incomplete / awaiting_payment (ancien
  // flow, paiement avant validation) et validated (paiement après validation).
  // Les autres (pending, rejected, suspended…) sont renvoyés vers /dashboard,
  // dont le layout les redirige vers leur page dédiée.
  if (!['incomplete', 'awaiting_payment', 'validated'].includes(profile.status)) {
    redirect('/dashboard')
  }

  // Compte validé déjà abonné : rien à choisir ici.
  if (profile.status === 'validated' && hasActiveSubscription(profile.subscription_status)) {
    redirect('/dashboard')
  }

  const offer = await getLaunchOfferStatus({ userId: user.id, vat: profile.vat_number })

  const displayName =
    profile.company_name || profile.first_name || 'votre boutique'

  return (
    <PlanSelectionClient
      offer={{
        available: offer.available,
        placesLeft: offer.placesLeft,
        feeWaived: offer.feeWaived,
        freeLeft: offer.freeLeft,
      }}
      // Calculée côté serveur : même date que le message de la page Stripe.
      chargeDateLabel={getEarlyBirdChargeDateLabel()}
      displayName={displayName}
    />
  )
}

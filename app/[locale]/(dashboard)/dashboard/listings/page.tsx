import type { Metadata } from 'next'
import { localeRedirect } from '@/i18n/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { validateListingType } from '@/lib/validations/query-params'
import { hasActiveSubscription, isPastDue } from '@/lib/subscription'
import { myListingsCopy as c } from '@/lib/copy/espace'
import { loadMyListings } from '@/components/espace/espace-data'
import { MyListingsView } from '@/components/espace/MyListingsView'
import shop from '@/components/shop/shop.module.css'
import e from '@/components/espace/espace.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${c.metaTitle}`,
}

interface SearchParams {
  search?: string
  status?: string
  type?: string
  page?: string
  pageSize?: string
}

export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  // Vérifier le statut d'abonnement (admins exemptés)
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('role, subscription_status')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin'
  // past_due garde l'accès au dashboard mais ne crée plus d'annonce.
  const subscriptionActive = isAdmin || hasActiveSubscription(profile?.subscription_status)
  const paymentPastDue = !isAdmin && isPastDue(profile?.subscription_status)

  // Le filtre par type reste accepté dans l'URL (comportement existant).
  const type = validateListingType(params.type) ?? null
  const all = await loadMyListings(user.id, type)

  if (!all) {
    return (
      <div className={shop.page}>
        <div className={e.wrap}>Erreur de chargement</div>
      </div>
    )
  }

  return (
    <MyListingsView
      all={all}
      params={params}
      type={type}
      subscriptionActive={subscriptionActive}
      paymentPastDue={paymentPastDue}
    />
  )
}

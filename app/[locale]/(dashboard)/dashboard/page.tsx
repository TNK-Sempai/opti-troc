import type { Metadata } from 'next'
import { localeRedirect } from '@/i18n/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { hasActiveSubscription } from '@/lib/subscription'
import { overviewCopy as c } from '@/lib/copy/espace'
import { loadOverview } from '@/components/espace/espace-data'
import { subscriptionView } from '@/components/espace/subscription-view'
import { OverviewView } from '@/components/espace/OverviewView'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${c.metaTitle}`,
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ annonces?: string }>
}) {
  const { annonces } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  const [{ data: profile }, data] = await Promise.all([
    supabaseAdmin
      .from('user_profiles')
      .select(
        'first_name, company_name, role, subscription_status, subscription_plan, trial_ends_at, early_bird_used_at, early_bird_fee_waived'
      )
      .eq('id', user.id)
      .single(),
    loadOverview(user.id),
  ])

  const isAdmin = profile?.role === 'admin'
  // Même règle que Mes annonces : past_due garde l'accès mais ne crée plus d'annonce.
  const canCreate = isAdmin || hasActiveSubscription(profile?.subscription_status)
  const sub = subscriptionView(profile ?? {})

  return (
    <OverviewView
      firstName={profile?.first_name ?? null}
      companyName={profile?.company_name ?? null}
      isAdmin={isAdmin}
      canCreate={canCreate}
      mineTab={annonces === 'vendues' ? 'sold' : 'online'}
      sub={sub}
      data={data}
    />
  )
}

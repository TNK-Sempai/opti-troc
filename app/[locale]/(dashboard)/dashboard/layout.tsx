import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { localeRedirect } from '@/i18n/server'
import { canAccessApp } from '@/lib/subscription'
import Header from '@/components/layout/HeaderWrapper'
import Footer from '@/components/layout/Footer'
import { EspaceTabs } from '@/components/espace/EspaceTabs'
import { loadTabCounts } from '@/components/espace/espace-data'

// Espace privé : jamais indexé ni suivi (bloc 14).
export const metadata: Metadata = { robots: NO_INDEX }

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, role, subscription_status')
    .eq('id', user.id)
    .single()

  // Même règle que proxy.ts (canAccessApp) : admin, ou validé et abonné.
  // Chaque redirection vise une page hors du dashboard, donc sans boucle.
  if (!canAccessApp(profile)) {
    if (profile?.status === 'pending') {
      return localeRedirect('/onboarding/pending')
    } else if (profile?.status === 'incomplete') {
      return localeRedirect('/onboarding')
    } else if (
      profile?.status === 'awaiting_payment' ||
      profile?.status === 'validated'
    ) {
      // validated ici = sans abonnement en règle
      return localeRedirect('/inscription/plans')
    } else if (profile?.status === 'rejected') {
      return localeRedirect('/auth/rejected')
    } else if (profile?.status === 'suspended') {
      return localeRedirect('/auth/suspended')
    } else {
      // archived, profil absent ou statut inconnu : pas d'accès
      return localeRedirect('/')
    }
  }

  const isAdmin = profile?.role === 'admin'
  const counts = await loadTabCounts(user.id)

  return (
    <div className="min-h-screen bg-dust-grey flex flex-col">
      <Header />
      <EspaceTabs listings={counts.listings} wanted={counts.wanted} isAdmin={isAdmin} />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

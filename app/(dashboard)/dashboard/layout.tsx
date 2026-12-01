import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { canAccessApp } from '@/lib/subscription'
import { DashboardNav } from '@/components/dashboard/nav'
import Footer from '@/components/layout/Footer'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, role, subscription_status, company_name, first_name, last_name')
    .eq('id', user.id)
    .single()

  // Même règle que proxy.ts (canAccessApp) : admin, ou validé et abonné.
  // Chaque redirection vise une page hors du dashboard, donc sans boucle.
  if (!canAccessApp(profile)) {
    if (profile?.status === 'pending') {
      redirect('/onboarding/pending')
    } else if (profile?.status === 'incomplete') {
      redirect('/onboarding')
    } else if (
      profile?.status === 'awaiting_payment' ||
      profile?.status === 'validated'
    ) {
      // validated ici = sans abonnement en règle
      redirect('/inscription/plans')
    } else if (profile?.status === 'rejected') {
      redirect('/auth/rejected')
    } else if (profile?.status === 'suspended') {
      redirect('/auth/suspended')
    } else {
      // archived, profil absent ou statut inconnu : pas d'accès
      redirect('/')
    }
  }

  const isAdmin = profile?.role === 'admin'

  return (
    <div className="min-h-screen bg-dust-grey flex flex-col">
      <DashboardNav
        isAdmin={isAdmin}
        userProfile={{
          company_name: profile?.company_name,
          first_name: profile?.first_name,
          last_name: profile?.last_name,
        }}
        userEmail={user.email}
      />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
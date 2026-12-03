import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { AdminNav } from '@/components/admin/nav'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/admin/admin.module.css'

// Espace privé : jamais indexé ni suivi (bloc 14).
export const metadata: Metadata = { robots: NO_INDEX }

export default async function AdminLayout({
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
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    redirect('/dashboard')
  }

  // Nombres réels des onglets, lus après le contrôle d'accès.
  const [pending, messages] = await Promise.all([
    supabaseAdmin.from('user_profiles').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabaseAdmin.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
  ])

  return (
    <div className={`${shop.page} ${a.root}`}>
      <AdminNav pendingCount={pending.count ?? 0} newMessages={messages.count ?? 0} />
      <main>{children}</main>
    </div>
  )
}

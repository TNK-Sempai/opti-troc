import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logout } from '@/app/[locale]/(auth)/login/actions'
import { getTranslations } from 'next-intl/server'
import { getCopy } from '@/i18n/server'
import { AuthIcon, SignupShell, type AuthIconName } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'

export async function generateMetadata(): Promise<Metadata> {
  const { pendingCopy } = await getCopy('auth')
  return { title: pendingCopy.metaTitle }
}

const ITEM_ICONS: AuthIconName[] = ['file', 'clock', 'mail']

export default async function OnboardingPendingPage() {
  const [{ pendingCopy: c }, t] = await Promise.all([getCopy('auth'), getTranslations('auth')])
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('contact_name, first_name, created_at')
    .eq('id', user?.id)
    .single()

  return (
    <SignupShell step={4} stepDone title={c.title}>
      <div className={a.message}>
        <p className={`${a.lead} ${a.leadFlush}`}>{c.lead}</p>
        {c.items.map((item, index) => (
          <div key={item.title} className={`${shop.panel} ${a.messageItem}`}>
            <AuthIcon name={ITEM_ICONS[index]} />
            <span>
              <b>{item.title}</b>
              <span>{item.text}</span>
            </span>
          </div>
        ))}
      </div>
      <div className={a.actions}>
        <p className={a.hint}>{t('pendingCopy.hello', { name: profile?.first_name || profile?.contact_name || '' })}</p>
        <form action={logout}>
          <button type="submit" className={`${shop.btn} ${shop.btnLine}`}>
            {c.logout}
          </button>
        </form>
      </div>
    </SignupShell>
  )
}

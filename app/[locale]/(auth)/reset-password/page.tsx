import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/seo'
import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getCopy } from '@/i18n/server'
import { PASSWORD_RESET_COOKIE } from '@/lib/password-reset'
import { LoginShell } from '@/components/auth/AuthParts'
import { LoginAside } from '@/components/auth/LoginAside'
import a from '@/components/auth/auth.module.css'
import { ResetLinkExpired, ResetPasswordForm } from './ResetPasswordForm'

export async function generateMetadata(): Promise<Metadata> {
  const { resetPasswordCopy } = await getCopy('auth')
  return { title: resetPasswordCopy.metaTitle, robots: NO_INDEX }
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ lien?: string }>
}) {
  const { lien } = await searchParams
  const cookieStore = await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Formulaire seulement après un lien valide (session + cookie de la route de rappel).
  const valid = lien !== 'invalide' && !!user && cookieStore.get(PASSWORD_RESET_COOKIE)?.value === '1'

  return (
    <LoginShell
      aside={
        <Suspense fallback={<aside className={`${a.aside} ${a.asideOnly}`} />}>
          <LoginAside />
        </Suspense>
      }
    >
      {valid ? <ResetPasswordForm /> : <ResetLinkExpired />}
    </LoginShell>
  )
}

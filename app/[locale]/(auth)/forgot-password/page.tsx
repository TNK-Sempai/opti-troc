import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getCopy } from '@/i18n/server'
import { LoginShell } from '@/components/auth/AuthParts'
import { LoginAside } from '@/components/auth/LoginAside'
import a from '@/components/auth/auth.module.css'
import { ForgotPasswordForm } from './ForgotPasswordForm'

export async function generateMetadata(): Promise<Metadata> {
  const { forgotPasswordCopy } = await getCopy('auth')
  return { title: forgotPasswordCopy.metaTitle }
}

export default function ForgotPasswordPage() {
  return (
    <LoginShell
      aside={
        <Suspense fallback={<aside className={`${a.aside} ${a.asideOnly}`} />}>
          <LoginAside />
        </Suspense>
      }
    >
      <ForgotPasswordForm />
    </LoginShell>
  )
}

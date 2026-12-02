import type { Metadata } from 'next'
import { Suspense } from 'react'
import { forgotPasswordCopy } from '@/lib/copy/auth'
import { LoginShell } from '@/components/auth/AuthParts'
import { LoginAside } from '@/components/auth/LoginAside'
import a from '@/components/auth/auth.module.css'
import { ForgotPasswordForm } from './ForgotPasswordForm'

export const metadata: Metadata = {
  title: forgotPasswordCopy.metaTitle,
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

'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@/i18n/navigation'
import { forgotPasswordSchema, type ForgotPasswordForm as ForgotValues } from '@/lib/validations/auth'
import { useCopy } from '@/i18n/use-copy'
import { useErrorText } from '@/i18n/use-error-text'
import { AlertBox, FormError } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import { requestPasswordReset } from './actions'

export function ForgotPasswordForm() {
  const { forgotPasswordCopy: c } = useCopy('auth')
  const errorText = useErrorText()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const form = useForm<ForgotValues>({ resolver: zodResolver(forgotPasswordSchema) })
  const errors = form.formState.errors

  const onSubmit = async (data: ForgotValues) => {
    setIsSubmitting(true)
    setError(null)
    try {
      const result = await requestPasswordReset(data.email)
      if (!result.success) throw new Error(result.error)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <h1 className={a.title}>{c.title}</h1>
      <p className={a.lead}>{c.lead}</p>

      {sent ? (
        <div className={a.form}>
          <AlertBox tone="ok">{c.sent}</AlertBox>
          <p className={a.hint}>{c.sentHint}</p>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(onSubmit)} className={a.form} noValidate>
          {error && <AlertBox>{errorText(error)}</AlertBox>}
          <div className={a.field}>
            <label htmlFor="email" className={a.label}>
              {c.email}
            </label>
            <input
              id="email"
              type="email"
              className={`${shop.input} ${a.input} ${errors.email ? a.inputInvalid : ''}`}
              placeholder={c.emailPlaceholder}
              autoComplete="email"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...form.register('email')}
            />
            <FormError id="email-error" message={errors.email?.message} />
          </div>
          <button
            type="submit"
            className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}
            disabled={isSubmitting}
          >
            {isSubmitting ? c.submitting : c.submit}
          </button>
        </form>
      )}

      <p className={a.switch}>
        <Link href="/login" className={shop.link}>
          {c.backToLogin}
        </Link>
      </p>
    </>
  )
}

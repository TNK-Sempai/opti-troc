'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@/i18n/navigation'
import { resetPasswordSchema, type ResetPasswordForm as ResetValues } from '@/lib/validations/auth'
import { useCopy } from '@/i18n/use-copy'
import { useErrorText } from '@/i18n/use-error-text'
import { AlertBox, FormError } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import { updatePassword } from './actions'

export function ResetPasswordForm() {
  const { resetPasswordCopy: c } = useCopy('auth')
  const errorText = useErrorText()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)

  const form = useForm<ResetValues>({ resolver: zodResolver(resetPasswordSchema) })
  const errors = form.formState.errors

  const onSubmit = async (data: ResetValues) => {
    setIsSubmitting(true)
    setError(null)
    try {
      // En cas de succès, l'action redirige vers la connexion.
      const result = await updatePassword(data.password, data.confirmPassword)
      if (result?.expired) setExpired(true)
      else if (result && !result.success) setError(result.error)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (expired) return <ResetLinkExpired />

  return (
    <>
      <h1 className={a.title}>{c.title}</h1>
      <p className={a.lead}>{c.lead}</p>
      <form onSubmit={form.handleSubmit(onSubmit)} className={a.form} noValidate>
        {error && <AlertBox>{errorText(error)}</AlertBox>}
        <div className={a.field}>
          <label htmlFor="password" className={a.label}>
            {c.password}
          </label>
          <input
            id="password"
            type="password"
            className={`${shop.input} ${a.input} ${errors.password ? a.inputInvalid : ''}`}
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-hint password-error' : 'password-hint'}
            {...form.register('password')}
          />
          <p id="password-hint" className={a.hint}>
            {c.passwordHint}
          </p>
          <FormError id="password-error" message={errors.password?.message} />
        </div>
        <div className={a.field}>
          <label htmlFor="confirmPassword" className={a.label}>
            {c.confirmPassword}
          </label>
          <input
            id="confirmPassword"
            type="password"
            className={`${shop.input} ${a.input} ${errors.confirmPassword ? a.inputInvalid : ''}`}
            autoComplete="new-password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
            {...form.register('confirmPassword')}
          />
          <FormError id="confirmPassword-error" message={errors.confirmPassword?.message} />
        </div>
        <button
          type="submit"
          className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}
          disabled={isSubmitting}
        >
          {isSubmitting ? c.submitting : c.submit}
        </button>
      </form>
    </>
  )
}

export function ResetLinkExpired() {
  const { resetPasswordCopy: c } = useCopy('auth')
  return (
    <>
      <h1 className={a.title}>{c.expiredTitle}</h1>
      <p className={a.lead}>{c.expiredText}</p>
      <Link href="/forgot-password" className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}>
        {c.restart}
      </Link>
    </>
  )
}

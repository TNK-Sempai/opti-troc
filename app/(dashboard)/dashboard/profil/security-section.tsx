'use client'

import { useState } from 'react'
import { FormError } from '@/components/auth/AuthParts'
import { EspaceIcon } from '@/components/espace/EspaceParts'
import { CONTACT_EMAIL, mailto, profileCopy } from '@/lib/copy/espace'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import e from '@/components/espace/espace.module.css'
import { changePassword } from './actions'

const s = profileCopy.security

/** Changer le mot de passe ; la suppression du compte passe par un e-mail. */
export function SecuritySection() {
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentError, setCurrentError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    setSubmitting(true)
    setError(null)
    setCurrentError(null)
    setDone(false)
    try {
      const result = await changePassword(current, password, confirm)
      if (result.success) {
        setCurrent('')
        setPassword('')
        setConfirm('')
        setDone(true)
      } else if (result.field === 'currentPassword') {
        setCurrentError(result.error)
      } else {
        setError(result.error)
      }
    } catch {
      setError(s.error)
    } finally {
      setSubmitting(false)
    }
  }

  const input = (invalid: boolean) => `${shop.input} ${e.input} ${invalid ? e.inputInvalid : ''}`

  return (
    <>
      <form className={`${shop.panel} ${e.formPanel}`} onSubmit={onSubmit} noValidate aria-labelledby="security-title">
        <h2 id="security-title" className={e.h3}>
          {s.title}
        </h2>
        <div className={a.field}>
          <label htmlFor="currentPassword" className={a.label}>
            {s.current}
          </label>
          <input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            className={input(!!currentError)}
            value={current}
            onChange={(ev) => setCurrent(ev.target.value)}
            aria-invalid={currentError ? true : undefined}
            aria-describedby={currentError ? 'currentPassword-error' : undefined}
          />
          <FormError id="currentPassword-error" message={currentError} />
        </div>
        <div className={e.grid2}>
          <div className={a.field}>
            <label htmlFor="newPassword" className={a.label}>
              {s.next}
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              className={input(false)}
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              aria-describedby="newPassword-hint"
            />
            <span id="newPassword-hint" className={e.hint}>
              {s.hint}
            </span>
          </div>
          <div className={a.field}>
            <label htmlFor="confirmPassword" className={a.label}>
              {s.confirm}
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              className={input(false)}
              value={confirm}
              onChange={(ev) => setConfirm(ev.target.value)}
            />
          </div>
        </div>
        {error && (
          <p className={a.alert} role="alert">
            <EspaceIcon name="alert" small />
            {error}
          </p>
        )}
        {done && (
          <p className={a.notice} role="status">
            {s.success}
          </p>
        )}
        <div className={e.formEnd}>
          <button type="submit" className={`${shop.btn} ${shop.btnGold}`} disabled={submitting} aria-busy={submitting}>
            {submitting ? s.submitting : s.submit}
          </button>
        </div>
      </form>

      <div className={`${shop.panel} ${e.danger}`}>
        <span>
          <b>{s.deleteTitle}</b>
          <span className={e.hint}>
            {s.deleteText} <a href={mailto(s.deleteSubject)} className={e.inlineLink}>{CONTACT_EMAIL}</a>
          </span>
        </span>
      </div>
    </>
  )
}

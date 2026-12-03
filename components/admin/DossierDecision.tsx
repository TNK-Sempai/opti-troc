'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { rejectUser, validateUser } from '@/app/actions/users'
import { adminCommon, dossiersCopy as c } from '@/lib/copy/admin'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

/** Contrôles : aide-mémoire local, rien n'est enregistré. */
export function DossierChecks({ dossierId }: { dossierId: string }) {
  return (
    <fieldset className={a.checks} key={dossierId}>
      <legend className={a.eyebrow}>{c.checksTitle}</legend>
      {c.checks.map((label) => (
        <label key={label} className={a.check}>
          <input type="checkbox" />
          {label}
        </label>
      ))}
      <span className={shop.hint}>{c.checksHint}</span>
    </fieldset>
  )
}

/**
 * Décision : refus avec motif (passé à rejectUser) ou validation (validateUser).
 * Confirmation avant chaque action ; les actions serveur ne changent pas.
 */
export function DossierDecision({ userId, company }: { userId: string; company: string }) {
  const router = useRouter()
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const isOther = reason === c.reasons[c.reasons.length - 1]

  function composedReason() {
    const extra = detail.trim()
    if (isOther) return extra
    return extra ? `${reason}. ${extra}` : reason
  }

  function reject() {
    if (!reason) {
      setError(c.reasonRequired)
      return
    }
    if (isOther && !detail.trim()) {
      setError(c.otherRequired)
      return
    }
    const motif = composedReason()
    if (!window.confirm(c.confirmReject(company, motif))) return
    setError(null)
    startTransition(async () => {
      const result = await rejectUser(userId, motif)
      if (result.success) router.push('/admin?fait=refuse')
      else setError(adminCommon.error(result.error ?? ''))
    })
  }

  function validate() {
    if (!window.confirm(c.confirmValidate(company))) return
    setError(null)
    startTransition(async () => {
      const result = await validateUser(userId)
      if (result.success) router.push('/admin?fait=valide')
      else setError(adminCommon.error(result.error ?? ''))
    })
  }

  return (
    <div className={a.decision}>
      <div className={a.decisionRow}>
        <select
          className={`${shop.select} ${a.reasonSelect}`}
          aria-label={c.reasonLabel}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          disabled={pending}
        >
          <option value="">{c.reasonPlaceholder}</option>
          {c.reasons.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button type="button" className={`${shop.btn} ${a.btnDanger}`} onClick={reject} disabled={pending}>
          {pending ? c.working : c.reject}
        </button>
        <button type="button" className={`${shop.btn} ${shop.btnGold}`} onClick={validate} disabled={pending}>
          {pending ? c.working : c.validate}
        </button>
      </div>
      {reason && (
        <div>
          <label htmlFor="reject-detail" className={a.fieldLabel}>
            {c.detailLabel}
            <small>{c.detailHint}</small>
          </label>
          <textarea
            id="reject-detail"
            className={`${shop.input} ${a.reasonText}`}
            value={detail}
            maxLength={500}
            onChange={(e) => setDetail(e.target.value)}
            disabled={pending}
          />
        </div>
      )}
      {error && (
        <p className={a.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

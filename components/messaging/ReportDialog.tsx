'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { reportConversation } from '@/app/[locale]/(dashboard)/dashboard/messages/actions'
import { REPORT_REASONS, messagerieCopy, type ReportReason } from '@/lib/copy/messagerie'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import { MIcon } from './MessagingParts'

const c = messagerieCopy.report

/**
 * Fenêtre « Signaler la conversation » : motif, commentaire facultatif.
 * <dialog> natif : piège du focus, Échap et retour du focus gérés par le navigateur.
 */
export function ReportDialog({ conversationId, onClose }: { conversationId: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [comment, setComment] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [pending, startTransition] = useTransition()

  // Pas de close() au démontage : il déclencherait onClose (double effet du
  // mode strict). Retiré du DOM, le <dialog> se ferme de lui-même.
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!reason) {
      setError(c.errors.reason)
      return
    }
    setError(null)
    startTransition(async () => {
      try {
        const result = await reportConversation({ conversationId, reason, comment })
        if (result.success) setDone(true)
        else setError(result.error)
      } catch {
        setError(c.errors.generic)
      }
    })
  }

  return (
    <dialog
      ref={ref}
      className={`${shop.page} ${m.dialog}`}
      aria-labelledby="report-title"
      onClose={onClose}
      onClick={(e) => {
        // Clic sur le fond : fermeture.
        if (e.target === ref.current) ref.current?.close()
      }}
    >
      <form className={m.dialogBody} onSubmit={submit} noValidate>
        <div className={m.dialogHead}>
          <h2 id="report-title">{c.title}</h2>
          <button type="button" className={m.iconBtn} onClick={() => ref.current?.close()} aria-label={c.close}>
            <MIcon name="close" />
          </button>
        </div>

        {done ? (
          <>
            <p className={m.dialogDone} role="status">
              <MIcon name="check" small />
              {c.done}
            </p>
            <div className={m.dialogActions}>
              <button type="button" className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`} onClick={() => ref.current?.close()}>
                {c.close}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className={m.dialogIntro}>{c.intro}</p>
            <fieldset className={m.reasons}>
              <legend>{c.reasonLegend}</legend>
              {REPORT_REASONS.map((key) => (
                <label key={key} className={m.reason}>
                  <input
                    type="radio"
                    name="reason"
                    value={key}
                    checked={reason === key}
                    onChange={() => setReason(key)}
                  />
                  {c.reasons[key]}
                </label>
              ))}
            </fieldset>
            <div>
              <label htmlFor="report-comment" className={m.commentLabel}>
                {c.commentLabel}
                <small>{c.optional}</small>
              </label>
              <textarea
                id="report-comment"
                className={`${shop.input} ${m.comment}`}
                value={comment}
                maxLength={c.commentMax}
                onChange={(e) => setComment(e.target.value)}
                aria-describedby="report-count"
              />
              <div id="report-count" className={m.counter}>
                {c.counter(comment.length, c.commentMax)}
              </div>
            </div>
            {error && (
              <p className={m.dialogError} role="alert">
                {error}
              </p>
            )}
            <div className={m.dialogActions}>
              <button type="button" className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`} onClick={() => ref.current?.close()}>
                {c.cancel}
              </button>
              <button type="submit" className={`${shop.btn} ${shop.btnSm} ${shop.btnGold}`} disabled={pending} aria-busy={pending}>
                {pending ? c.sending : c.submit}
              </button>
            </div>
          </>
        )}
      </form>
    </dialog>
  )
}

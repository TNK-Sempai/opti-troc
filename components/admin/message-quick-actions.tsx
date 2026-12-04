'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { archiveMessage, unarchiveMessage, updateMessageStatus } from '@/app/actions/messages'
import { messagesCopy } from '@/lib/copy/admin'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

const t = messagesCopy.actions
const d = messagesCopy.dialog

interface MessageInfo {
  id: string
  name: string
  email: string
  subject: string
  status: string
  /** Message archivé (archived_at renseigné). */
  archived?: boolean
}

/** Réponse par messagerie interne : même route et même passage à « répondu » qu'avant. */
export function MessageReplyButton({ message }: { message: MessageInfo }) {
  const router = useRouter()
  const ref = useRef<HTMLDialogElement>(null)
  const [replyContent, setReplyContent] = useState('')
  const [replying, setReplying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleInternalReply() {
    if (!replyContent.trim()) {
      setError(d.empty)
      return
    }
    setReplying(true)
    setError(null)
    try {
      const response = await fetch('/api/admin/send-internal-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: message.email,
          subject: d.subject(message.subject),
          content: replyContent.trim(),
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || d.error)
      }
      const statusResult = await updateMessageStatus(message.id, 'replied')
      if (!statusResult.success) {
        // La réponse est partie : on le dit, et on n'efface pas le texte.
        router.refresh()
        throw new Error(messagesCopy.errors.replyStatus)
      }
      ref.current?.close()
      setReplyContent('')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : d.error)
    } finally {
      setReplying(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleInternalReply()
    }
  }

  const titleId = `reply-${message.id}`
  return (
    <>
      <button
        type="button"
        className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
        onClick={() => {
          setError(null)
          ref.current?.showModal()
        }}
      >
        {t.reply}
      </button>
      <dialog
        ref={ref}
        className={a.dialog}
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === ref.current) ref.current?.close()
        }}
      >
        <div className={a.dialogBody}>
          <div className={a.dialogHead}>
            <h2 id={titleId}>{d.title}</h2>
            <button type="button" className={a.iconBtn} onClick={() => ref.current?.close()} aria-label={d.close}>
              <svg viewBox="0 0 24 24" className={shop.icon} aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <p className={a.dialogIntro}>{d.to(message.name, message.email, message.subject)}</p>
          <div>
            <label htmlFor={`${titleId}-text`} className={a.fieldLabel}>
              {d.label}
            </label>
            <textarea
              id={`${titleId}-text`}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={d.placeholder}
              className={`${shop.input} ${a.reasonText}`}
              rows={6}
              disabled={replying}
            />
            <span className={shop.hint}>{d.hint}</span>
          </div>
          {error && (
            <p className={a.error} role="alert">
              {error}
            </p>
          )}
          <div className={a.dialogActions}>
            <button
              type="button"
              className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
              onClick={() => ref.current?.close()}
              disabled={replying}
            >
              {d.cancel}
            </button>
            <button
              type="button"
              className={`${shop.btn} ${shop.btnSm} ${shop.btnGold}`}
              onClick={handleInternalReply}
              disabled={!replyContent.trim() || replying}
              aria-busy={replying}
            >
              {replying ? d.sending : d.send}
            </button>
          </div>
        </div>
      </dialog>
    </>
  )
}

/** Actions secondaires existantes : e-mail, marquer répondu ou non, archiver ou désarchiver. */
export function MessageQuickActions({ message }: { message: MessageInfo }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const btn = `${shop.btn} ${shop.btnSm} ${shop.btnLine}`

  /** Lance une action admin ; un échec (y compris aucune ligne modifiée) est affiché. */
  async function run(action: () => Promise<{ success: boolean; error?: string }>) {
    setIsLoading(true)
    setError(null)
    try {
      const result = await action()
      if (!result.success) setError(result.error ?? messagesCopy.errors.failed)
      router.refresh()
    } catch {
      setError(messagesCopy.errors.failed)
    } finally {
      setIsLoading(false)
    }
  }

  async function handleEmailReply() {
    window.open(`mailto:${message.email}`, '_blank')
    if (message.status === 'new') await run(() => updateMessageStatus(message.id, 'read'))
  }

  async function setStatus(status: 'replied' | 'new') {
    await run(() => updateMessageStatus(message.id, status))
  }

  async function handleArchive() {
    if (!confirm(messagesCopy.archiveConfirm)) return
    await run(() => archiveMessage(message.id))
  }

  async function handleUnarchive() {
    await run(() => unarchiveMessage(message.id))
  }

  return (
    <>
      <div className={a.actionsRow}>
        <button type="button" onClick={handleEmailReply} disabled={isLoading} className={btn}>
          {t.email}
        </button>
        {message.status !== 'replied' ? (
          <button type="button" onClick={() => setStatus('replied')} disabled={isLoading} className={btn}>
            {t.markReplied}
          </button>
        ) : (
          <button type="button" onClick={() => setStatus('new')} disabled={isLoading} className={btn}>
            {t.markUnreplied}
          </button>
        )}
        {message.archived ? (
          <button type="button" onClick={handleUnarchive} disabled={isLoading} className={btn}>
            {t.unarchive}
          </button>
        ) : (
          <button type="button" onClick={handleArchive} disabled={isLoading} className={`${shop.btn} ${shop.btnSm} ${a.btnDanger}`}>
            {t.archive}
          </button>
        )}
      </div>
      {error && (
        <p className={a.error} role="alert">
          {error}
        </p>
      )}
    </>
  )
}

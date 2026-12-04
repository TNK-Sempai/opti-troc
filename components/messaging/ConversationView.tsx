'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase/client'
import { logError } from '@/lib/logger'
import { euros } from '@/lib/copy/home'
import { ONLINE_STATUS, PUBLIC_PAGE_STATUSES, RESERVED_STATUS, SOLD_STATUS } from '@/lib/copy/listing-statuses'
import { messagerieCopy } from '@/lib/copy/messagerie'
import { ListingStatusBadge } from '@/components/espace/EspaceParts'
import { listingHref } from '@/components/shop/return-link'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import { ConversationInfo } from './ConversationAside'
import { AboutThumb, Avatar, MIcon, dateSeparator, dayOf, memberName, memberPlace, messageTime } from './MessagingParts'
import type { ConversationData, ConversationListing, MessageData } from './types'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

const c = messagerieCopy.thread
const menuCopy = messagerieCopy.menu

interface ConversationViewProps {
  conversation: ConversationData
  currentUserId: string
  onBack: () => void
  onMessageActivity: () => void
  onDeleted: () => void
  onReport: () => void
}

/** Lien de l'encart : fiche publique si elle est visible, sinon la fiche du vendeur. */
function listingLink(listing: ConversationListing, isSeller: boolean): string | null {
  if ((PUBLIC_PAGE_STATUSES as readonly string[]).includes(listing.status)) return listingHref(listing.id)
  return isSeller ? `/dashboard/listings/${listing.id}` : null
}

function AboutCard({ conversation }: { conversation: ConversationData }) {
  const locale = useLocale() as AppLocale
  const { listing, wantedTitle } = conversation
  if (listing) {
    const href = listingLink(listing, conversation.role === 'seller')
    const flagged = listing.status === RESERVED_STATUS || listing.status === SOLD_STATUS
    const body = (
      <>
        <AboutThumb photoUrl={listing.photoUrl} />
        <span className={m.aboutMain}>
          <span className={m.aboutTitle}>
            <b>{listing.title}</b>
            {flagged && <ListingStatusBadge status={listing.status} />}
          </span>
          {listing.spec && <span className={shop.cardSpec}>{listing.spec}</span>}
        </span>
        {listing.price !== null && (
          <span className={`${shop.price} ${m.aboutPrice} ${listing.status === SOLD_STATUS ? m.aboutPriceDim : ''}`}>
            {euros(listing.price, locale)}
          </span>
        )}
      </>
    )
    return href ? (
      <Link href={href} className={m.about} aria-label={c.listingLink(listing.title)}>
        {body}
      </Link>
    ) : (
      <div className={m.about}>{body}</div>
    )
  }
  if (wantedTitle) {
    return (
      <div className={m.about}>
        <AboutThumb photoUrl={null} wanted />
        <span className={m.aboutMain}>
          <span className={shop.hint}>{c.wantedEyebrow}</span>
          <span className={m.aboutTitle}>
            <b>{wantedTitle}</b>
          </span>
        </span>
      </div>
    )
  }
  if (conversation.listing_id) {
    return (
      <div className={m.about}>
        <AboutThumb photoUrl={null} />
        <span className={m.aboutMain}>
          <span className={shop.hint}>{c.removedListing}</span>
        </span>
      </div>
    )
  }
  return null
}

/** Menu ⋮ : détails (tablette et mobile), Aide, Signaler, Supprimer. */
function ThreadMenu({
  conversationId,
  detailsOpen,
  onToggleDetails,
  onReport,
  onDeleted,
}: {
  conversationId: string
  detailsOpen: boolean
  onToggleDetails: () => void
  onReport: () => void
  onDeleted: () => void
}) {
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointer(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Archivage : même appel qu'avant (PATCH action archive).
  async function remove() {
    setOpen(false)
    if (!window.confirm(menuCopy.confirmRemove)) return
    setRemoving(true)
    try {
      const res = await fetch(`/api/conversations/${conversationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      })
      if (res.ok) onDeleted()
      else window.alert(menuCopy.removeError)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className={m.menuWrap} ref={wrapRef}>
      <button
        type="button"
        className={m.iconBtn}
        aria-label={c.more}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="thread-menu"
        onClick={() => setOpen((v) => !v)}
        disabled={removing}
      >
        <MIcon name="more" />
      </button>
      {open && (
        <ul id="thread-menu" className={m.menu}>
          <li className={m.menuTablet}>
            <button
              type="button"
              className={m.menuItem}
              aria-pressed={detailsOpen}
              onClick={() => {
                setOpen(false)
                onToggleDetails()
              }}
            >
              <MIcon name="user" small />
              {menuCopy.details}
            </button>
          </li>
          <li>
            <Link href={menuCopy.help.href} className={m.menuItem} onClick={() => setOpen(false)}>
              <MIcon name="help" small />
              {menuCopy.help.label}
            </Link>
          </li>
          <li>
            <button
              type="button"
              className={m.menuItem}
              onClick={() => {
                setOpen(false)
                onReport()
              }}
            >
              <MIcon name="flag" small />
              {menuCopy.report}
            </button>
          </li>
          <li>
            <button type="button" className={`${m.menuItem} ${m.menuDanger}`} onClick={remove}>
              <MIcon name="trash" small />
              {menuCopy.remove}
            </button>
          </li>
        </ul>
      )}
    </div>
  )
}

export function ConversationView({
  conversation,
  currentUserId,
  onBack,
  onMessageActivity,
  onDeleted,
  onReport,
}: ConversationViewProps) {
  const locale = useLocale() as AppLocale
  const [messages, setMessages] = useState<MessageData[]>([])
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const supabase = createClient()

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [])

  const loadMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
        credentials: 'include',
      })
      if (res.ok) {
        const data = await res.json()
        setMessages(data.messages || [])
      } else {
        logError('ConversationView', res.status)
      }
    } catch (e) {
      logError('ConversationView', e)
    }
    setLoading(false)
  }, [conversation.id])

  // Chargement des messages et abonnement temps réel (inchangés).
  useEffect(() => {
    // Remise à zéro voulue à chaque changement de conversation (règle
    // ajoutée par eslint-plugin-react-hooks 7.1 avec Next.js 16.5).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true)
    setMessages([])
    setDetailsOpen(false)
    // La lecture marque la conversation comme lue : la liste est rafraîchie
    // pour que le point doré et le filtre « Non lues » restent exacts.
    loadMessages().then(onMessageActivity)

    const channel = supabase
      .channel(`conv-view:${conversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
        },
        () => {
          loadMessages()
          onMessageActivity()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation.id])

  useEffect(() => {
    if (!loading) {
      setTimeout(scrollToBottom, 60)
    }
  }, [messages, loading, scrollToBottom])

  function resize(el: HTMLTextAreaElement) {
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 128) + 'px'
  }

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setContent(e.target.value)
    resize(e.target)
  }

  async function handleSend() {
    if (!content.trim() || sending) return
    setSending(true)
    setSendError(false)
    const messageContent = content.trim()
    setContent('')

    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
    }

    const res = await fetch(`/api/conversations/${conversation.id}/messages`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: messageContent }),
    })

    if (!res.ok) {
      setContent(messageContent)
      setSendError(true)
    } else {
      await loadMessages()
      onMessageActivity()
    }
    setSending(false)
    inputRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  /** Réponse rapide : insère le texte dans le champ, sans l'envoyer. */
  function insertQuick(text: string) {
    const phrase = `${text}.`
    setContent((prev) => (prev.trim() ? `${prev.trimEnd()} ${phrase}` : phrase))
    requestAnimationFrame(() => {
      const el = inputRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
      resize(el)
    })
  }

  const member = conversation.otherParticipant
  const place = memberPlace(member)
  const isSeller = conversation.role === 'seller'
  const notice = conversation.listing ? c.statusNotice[conversation.listing.status] : undefined

  return (
    <>
      <div className={m.threadHead}>
        <button type="button" onClick={onBack} className={`${m.iconBtn} ${m.backBtn}`} aria-label={c.back}>
          <MIcon name="chevronLeft" />
        </button>
        <Avatar member={member} size="s" />
        <span className={m.threadWho}>
          <b>{memberName(member)}</b>
          {member?.verified ? (
            <span className={m.verified}>
              <MIcon name="shield" small />
              <span>{c.verified(place)}</span>
            </span>
          ) : (
            place && <span className={shop.hint}>{place}</span>
          )}
        </span>
        <ThreadMenu
          conversationId={conversation.id}
          detailsOpen={detailsOpen}
          onToggleDetails={() => setDetailsOpen((v) => !v)}
          onReport={onReport}
          onDeleted={onDeleted}
        />
      </div>

      <AboutCard conversation={conversation} />

      {detailsOpen && (
        <div className={m.details}>
          <div className={m.asideBody}>
            <ConversationInfo conversation={conversation} onListingChanged={onMessageActivity} />
          </div>
        </div>
      )}

      <div ref={scrollRef} className={m.messages} aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className={m.threadState}>{c.loading}</p>
        ) : messages.length === 0 ? (
          <p className={m.threadState}>{c.empty}</p>
        ) : (
          messages.map((msg, i) => {
            const own = msg.sender_id === currentUserId
            const newDay = i === 0 || dayOf(messages[i - 1].created_at) !== dayOf(msg.created_at)
            return (
              <Fragment key={msg.id}>
                {newDay && <span className={m.dateSep}>{dateSeparator(msg.created_at, locale)}</span>}
                <div className={`${m.msg} ${own ? m.msgOut : ''}`}>
                  <div className={m.bubble}>{msg.content}</div>
                  <span className={m.msgTime}>{messageTime(msg.created_at, locale)}</span>
                </div>
              </Fragment>
            )
          })
        )}
      </div>

      <div className={m.composer}>
        {notice && (
          <p className={m.notice}>
            <MIcon name="info" small />
            {notice}
          </p>
        )}
        {isSeller && conversation.listing?.status === ONLINE_STATUS && (
          <div className={m.quick} role="group" aria-label={c.quickLabel}>
            {c.quickReplies.map((q) => (
              <button key={q} type="button" className={`${shop.chip} ${m.quickChip}`} onClick={() => insertQuick(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        <div className={m.sendRow}>
          <label className={m.field}>
            <span className={m.srOnly}>{c.inputLabel}</span>
            <textarea
              ref={inputRef}
              value={content}
              onChange={handleTextareaInput}
              onKeyDown={handleKeyDown}
              placeholder={c.placeholder}
              rows={1}
              disabled={sending}
            />
          </label>
          <button
            type="button"
            onClick={handleSend}
            disabled={!content.trim() || sending}
            className={`${shop.btn} ${shop.btnGold} ${m.sendBtn}`}
            aria-label={sending ? c.sending : c.send}
            aria-busy={sending}
          >
            <MIcon name="send" />
          </button>
        </div>
        {sendError && (
          <p className={m.sendError} role="alert">
            {c.sendError}
          </p>
        )}
      </div>
    </>
  )
}

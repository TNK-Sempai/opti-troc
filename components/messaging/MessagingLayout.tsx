'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useRouter } from '@/i18n/navigation'
import { logError } from '@/lib/logger'
import { messagerieCopy } from '@/lib/copy/messagerie'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import { ConversationsList } from './ConversationsList'
import { ConversationView } from './ConversationView'
import { ConversationAside } from './ConversationAside'
import { ReportDialog } from './ReportDialog'
import type { ConversationData } from './types'

interface MessagingLayoutProps {
  currentUserId: string
}

/**
 * Messagerie (bloc 10) : liste, fil et panneau de droite. En dessous de
 * 1100 px, le panneau passe sous l'annonce (menu ⋮) ; en dessous de 700 px,
 * la liste puis le fil en plein écran.
 */
export function MessagingLayout({ currentUserId }: MessagingLayoutProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [conversations, setConversations] = useState<ConversationData[]>([])
  const [loading, setLoading] = useState(true)
  const [reportFor, setReportFor] = useState<string | null>(null)

  const selectedId = searchParams.get('conversation')
  const selected = conversations.find((conv) => conv.id === selectedId) || null

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setConversations(data.conversations || [])
      } else {
        const err = await res.json().catch(() => ({}))
        logError('MessagingLayout', { status: res.status, error: err })
      }
    } catch (e) {
      logError('MessagingLayout', e)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadConversations()
  }, [loadConversations])

  function selectConversation(id: string) {
    router.replace(`/dashboard/messages?conversation=${id}`, { scroll: false })
  }

  function handleBack() {
    router.replace('/dashboard/messages', { scroll: false })
  }

  function handleDeleted() {
    router.replace('/dashboard/messages', { scroll: false })
    loadConversations()
  }

  return (
    <div className={`${shop.page} ${m.root}`}>
      <section className={`${m.list} ${selected ? m.mobileHidden : ''}`} aria-label={messagerieCopy.list.title}>
        <ConversationsList
          conversations={conversations}
          selectedId={selectedId}
          onSelect={selectConversation}
          loading={loading}
          currentUserId={currentUserId}
        />
      </section>

      <section className={`${m.thread} ${selected ? '' : m.mobileHidden}`}>
        {selected ? (
          <ConversationView
            key={selected.id}
            conversation={selected}
            currentUserId={currentUserId}
            onBack={handleBack}
            onMessageActivity={loadConversations}
            onDeleted={handleDeleted}
            onReport={() => setReportFor(selected.id)}
          />
        ) : (
          <div className={m.placeholder}>
            <b>{messagerieCopy.thread.noSelection.title}</b>
            <p>{messagerieCopy.thread.noSelection.text}</p>
          </div>
        )}
      </section>

      {selected && (
        <ConversationAside
          conversation={selected}
          onListingChanged={loadConversations}
          onReport={() => setReportFor(selected.id)}
        />
      )}

      {reportFor && <ReportDialog conversationId={reportFor} onClose={() => setReportFor(null)} />}
    </div>
  )
}

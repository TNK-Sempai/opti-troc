'use client'

import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { espaceCommon } from '@/lib/copy/espace'
import { messagerieCopy, type ConversationFilter } from '@/lib/copy/messagerie'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import { Avatar, MIcon, aboutLabel, memberName } from './MessagingParts'
import type { ConversationData } from './types'

const c = messagerieCopy.list

interface ConversationsListProps {
  conversations: ConversationData[]
  selectedId: string | null
  onSelect: (id: string) => void
  loading: boolean
  currentUserId: string
}

const FILTERS: ConversationFilter[] = ['all', 'unread', 'sales', 'purchases']

function matches(conv: ConversationData, filter: ConversationFilter) {
  if (filter === 'unread') return conv.unreadCount > 0
  if (filter === 'sales') return conv.role === 'seller'
  if (filter === 'purchases') return conv.role === 'buyer'
  return true
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function ConversationsList({ conversations, selectedId, onSelect, loading, currentUserId }: ConversationsListProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ConversationFilter>('all')

  const unreadConversations = conversations.filter((conv) => conv.unreadCount > 0).length
  const query = normalize(search.trim())

  const shown = conversations.filter((conv) => {
    if (!matches(conv, filter)) return false
    if (!query) return true
    const p = conv.otherParticipant
    const haystack = [
      memberName(p),
      p?.first_name,
      p?.last_name,
      conv.listing?.title,
      conv.wantedTitle,
      conv.subject,
    ]
      .filter(Boolean)
      .join(' ')
    return normalize(haystack).includes(query)
  })

  return (
    <>
      <div className={m.listHead}>
        <label className={`${shop.search} ${m.listSearch}`}>
          <MIcon name="search" small />
          <span className={m.srOnly}>{c.searchLabel}</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={c.searchPlaceholder}
            aria-label={c.searchLabel}
          />
        </label>
        <div className={m.filters} role="group" aria-label={c.filtersLabel}>
          {FILTERS.map((key) => {
            const label = key === 'unread' ? c.filters.unread(unreadConversations) : c.filters[key]
            return (
              <button
                key={key}
                type="button"
                className={`${shop.chip} ${m.filter}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {loading ? (
        <div className={m.rows} aria-busy="true" aria-label={c.loading}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={m.skeleton} aria-hidden="true">
              <span className={m.avatar} />
              <span className={m.skeletonLines}>
                <span className={m.sk1} />
                <span className={m.sk2} />
                <span className={m.sk3} />
              </span>
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className={m.listEmpty}>
          <b>{c.empty.title}</b>
          <p>{c.empty.text}</p>
          <Link href={c.empty.cta.href} className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
            {c.empty.cta.label}
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <div className={m.listEmpty}>
          <p>{c.noResult}</p>
        </div>
      ) : (
        <ul className={m.rows}>
          {shown.map((conv) => {
            const on = conv.id === selectedId
            const unread = conv.unreadCount > 0 && !on
            const about = aboutLabel(conv)
            const last = conv.lastMessage
            const when = conv.last_message_at ?? last?.created_at ?? conv.created_at
            return (
              <li key={conv.id}>
                <button
                  type="button"
                  onClick={() => onSelect(conv.id)}
                  className={`${m.row} ${on ? m.rowOn : ''} ${unread ? m.rowUnread : ''}`}
                  aria-current={on ? 'true' : undefined}
                >
                  <Avatar member={conv.otherParticipant} />
                  <span className={m.rowMain}>
                    <span className={m.rowTop}>
                      <span className={m.rowWho}>{memberName(conv.otherParticipant)}</span>
                      {when && <span className={m.rowWhen}>{espaceCommon.messageWhen(when)}</span>}
                    </span>
                    <span className={m.rowLast}>
                      {last?.sender_id === currentUserId && c.you}
                      {last?.content || conv.subject || c.newConversation}
                    </span>
                    {about && (
                      <span className={m.rowAbout}>
                        <MIcon name={conv.listing ? 'glasses' : 'search'} small />
                        <span>{about}</span>
                      </span>
                    )}
                  </span>
                  {unread && (
                    <span className={m.dot}>
                      <span className={m.srOnly}>{c.unreadDot}</span>
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

import type { Metadata } from 'next'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { contactSubjectLabel } from '@/lib/copy/contact'
import { validateMessageStatus } from '@/lib/validations/query-params'
import { adminShortDate, messageStatusLabels, messagesCopy as c } from '@/lib/copy/admin'
import { AdminAvatar, AdminPager, AdminSearch, FilterChips } from '@/components/admin/AdminParts'
import { MessageQuickActions, MessageReplyButton } from '@/components/admin/message-quick-actions'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: c.metaTitle }

interface SearchParams {
  status?: string
  search?: string
  page?: string
  pageSize?: string
}

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams

  // Tous les messages, archivés compris : le tri par onglet se fait ici.
  // Un message archivé (archived_at renseigné) ne figure que dans « Archivés ».
  const { data: messages, error } = await supabaseAdmin
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('[admin/messages] Lecture impossible', { code: error.code, message: error.message })
  }

  const showArchived = params.status === 'archived'
  const validStatus = showArchived ? undefined : validateMessageStatus(params.status)
  const all = (messages || []).filter((m) => !m.archived_at)
  const archived = (messages || []).filter((m) => !!m.archived_at)

  let filteredMessages = showArchived ? archived : validStatus ? all.filter((m) => m.status === validStatus) : all
  if (params.search) {
    const searchLower = params.search.toLowerCase()
    filteredMessages = filteredMessages.filter(
      (msg) =>
        msg.name.toLowerCase().includes(searchLower) ||
        msg.email.toLowerCase().includes(searchLower) ||
        contactSubjectLabel(msg.subject).toLowerCase().includes(searchLower) ||
        (msg.company && msg.company.toLowerCase().includes(searchLower))
    )
  }

  // Pagination (inchangée)
  const pageSizeVal = Math.min(parseInt(params.pageSize || '25') || 25, 100)
  const totalResults = filteredMessages.length
  const totalPages = Math.ceil(totalResults / pageSizeVal)
  const pageNum = Math.max(1, Math.min(parseInt(params.page || '1') || 1, totalPages || 1))
  const offsetVal = (pageNum - 1) * pageSizeVal
  const paginatedMessages = filteredMessages.slice(offsetVal, offsetVal + pageSizeVal)

  function buildUrl(overrides: Record<string, string>) {
    const base: Record<string, string> = {}
    if (params.status) base.status = params.status
    if (params.search) base.search = params.search
    base.pageSize = String(pageSizeVal)
    return `/admin/messages?${new URLSearchParams({ ...base, ...overrides }).toString()}`
  }

  const currentStatus = showArchived ? 'archived' : validStatus || 'all'

  return (
    <div className={a.wrap}>
      <div className={a.listHead}>
        <div>
          <h1 className={a.h1}>{c.title}</h1>
          <p className={a.sub}>{c.count(filteredMessages.length)}</p>
        </div>
        <AdminSearch defaultValue={params.search} placeholder={c.searchPlaceholder} hidden={{ status: params.status }} />
      </div>

      <FilterChips
        items={(['all', 'new', 'read', 'replied', 'archived'] as const).map((key) => ({
          href: `/admin/messages?status=${key}`,
          label: c.filters[key],
          count:
            key === 'archived'
              ? archived.length
              : key === 'all'
                ? all.length
                : all.filter((m) => m.status === key).length,
          on: currentStatus === key,
        }))}
      />

      <div className={`${shop.panel} ${a.rows}`}>
        {paginatedMessages.length === 0 ? (
          <div className={a.empty}>
            <b>{c.empty}</b>
            <p>{params.search || currentStatus !== 'all' ? c.emptyFiltered : c.emptyAll}</p>
          </div>
        ) : (
          <ul className={a.rows}>
            {paginatedMessages.map((message) => {
              const info = {
                id: message.id,
                name: message.name,
                email: message.email,
                subject: contactSubjectLabel(message.subject),
                status: message.status,
                archived: !!message.archived_at,
              }
              const tone = message.status === 'new' ? shop.badgeGold : message.status === 'replied' ? shop.badgeOk : ''
              return (
                <li key={message.id}>
                  <div className={a.row}>
                    <AdminAvatar name={message.name} seed={message.email ?? message.id} />
                    <span className={a.rowMain}>
                      <span className={a.rowTitle}>
                        {message.company ? `${message.name} · ${message.company}` : message.name}
                      </span>
                      <span className={a.rowSub}>
                        {[contactSubjectLabel(message.subject), adminShortDate(message.created_at)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className={a.rowSide}>
                      <span className={`${shop.badge} ${tone}`}>{messageStatusLabels[message.status] ?? message.status}</span>
                      <MessageReplyButton message={info} />
                    </span>
                    <details className={a.rowDetails}>
                      <summary>{c.read}</summary>
                      <p className={a.messageText}>{message.message}</p>
                      <MessageQuickActions message={info} />
                    </details>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <AdminPager page={pageNum} pageSize={pageSizeVal} total={totalResults} href={buildUrl} />
    </div>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { validateUserStatus } from '@/lib/validations/query-params'
import { hasActiveSubscription } from '@/lib/subscription'
import { subscriptionCopy } from '@/lib/copy/espace'
import { adminShortDate, userStatusLabels, usersCopy as c } from '@/lib/copy/admin'
import { AdminAvatar, AdminPager, AdminSearch, FilterChips } from '@/components/admin/AdminParts'
import { UserPrimaryAction } from '@/components/admin/user-action-buttons'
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

const PLAN_LABELS = subscriptionCopy.plans as Record<string, string>

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams

  let query = supabaseAdmin
    .from('user_profiles')
    .select('*')
    .order('created_at', { ascending: false })

  const validStatus = validateUserStatus(params.status)
  if (validStatus) {
    query = query.eq('status', validStatus)
  }

  const { data: users } = await query

  let filteredUsers = users || []
  if (params.search) {
    const searchLower = params.search.toLowerCase()
    filteredUsers = filteredUsers.filter(
      (user) =>
        user.first_name?.toLowerCase().includes(searchLower) ||
        user.last_name?.toLowerCase().includes(searchLower) ||
        user.company_name?.toLowerCase().includes(searchLower)
    )
  }

  // Pagination (inchangée)
  const pageSizeVal = Math.min(parseInt(params.pageSize || '25') || 25, 100)
  const totalResults = filteredUsers.length
  const totalPages = Math.ceil(totalResults / pageSizeVal)
  const pageNum = Math.max(1, Math.min(parseInt(params.page || '1') || 1, totalPages || 1))
  const offsetVal = (pageNum - 1) * pageSizeVal
  const paginatedUsers = filteredUsers.slice(offsetVal, offsetVal + pageSizeVal)

  function buildUrl(overrides: Record<string, string>) {
    const base: Record<string, string> = {}
    if (params.status) base.status = params.status
    if (params.search) base.search = params.search
    base.pageSize = String(pageSizeVal)
    return `/admin/users?${new URLSearchParams({ ...base, ...overrides }).toString()}`
  }

  // Nombres des filtres : calculés sur la liste chargée (sans filtre, ils sont exacts).
  const all = users || []
  const countOf = (s: string) => all.filter((u) => u.status === s).length
  const currentStatus = params.status || 'all'
  // Filtres reconnus par validateUserStatus (lib/validations/query-params).
  const filterKeys = ['all', 'validated', 'pending', 'rejected', 'suspended'] as const

  return (
    <div className={a.wrap}>
      <div className={a.listHead}>
        <div>
          <h1 className={a.h1}>{c.title}</h1>
          <p className={a.sub}>{c.count(filteredUsers.length)}</p>
        </div>
        <AdminSearch defaultValue={params.search} placeholder={c.searchPlaceholder} hidden={{ status: params.status }} />
      </div>

      <FilterChips
        items={filterKeys.map((key) => ({
          href: `/admin/users?status=${key}`,
          label: c.filters[key],
          count: validStatus ? undefined : key === 'all' ? all.length : countOf(key),
          on: currentStatus === key,
        }))}
      />

      <div className={`${shop.panel} ${a.rows}`}>
        {paginatedUsers.length === 0 ? (
          <div className={a.empty}>
            <b>{c.empty}</b>
            <p>{params.search || currentStatus !== 'all' ? c.emptyFiltered : c.emptyAll}</p>
          </div>
        ) : (
          <ul className={a.rows}>
            {paginatedUsers.map((user) => {
              const name =
                user.company_name || [user.first_name, user.last_name].filter(Boolean).join(' ') || user.id.slice(0, 8)
              const subscribed = hasActiveSubscription(user.subscription_status, { allowPastDue: true })
              const unpaid = user.status === 'validated' && user.role !== 'admin' && !subscribed
              const label =
                user.status === 'validated'
                  ? unpaid
                    ? c.validatedUnpaid
                    : c.active
                  : userStatusLabels[user.status] ?? userStatusLabels.incomplete
              const tone =
                user.status === 'validated' && !unpaid
                  ? shop.badgeOk
                  : user.status === 'pending' || unpaid || user.status === 'awaiting_payment'
                    ? shop.badgeGold
                    : user.status === 'rejected' || user.status === 'suspended'
                      ? a.badgeDanger
                      : ''
              const plan = user.subscription_plan ? PLAN_LABELS[user.subscription_plan] ?? null : null
              const info = [
                user.city,
                user.status === 'pending'
                  ? c.pendingInfo
                  : plan ?? (user.created_at ? c.registeredOn(adminShortDate(user.created_at)) : null),
              ]
                .filter(Boolean)
                .join(' · ')
              return (
                <li key={user.id}>
                  <div className={a.row}>
                    <AdminAvatar name={name} seed={user.id} />
                    <span className={a.rowMain}>
                      <Link href={`/admin/users/${user.id}`} className={a.rowTitle}>
                        {name}
                      </Link>
                      <span className={a.rowSub}>{info}</span>
                    </span>
                    <span className={a.rowSide}>
                      {user.role === 'admin' && <span className={shop.badge}>{c.admin}</span>}
                      <span className={`${shop.badge} ${tone}`}>{label}</span>
                      <UserPrimaryAction userId={user.id} status={user.status} />
                    </span>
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

/**
 * Éléments communs de l'administration (bloc 11) : avatar à initiales,
 * recherche, filtres et pagination. Sans état, utilisables côté serveur.
 */
import Link from 'next/link'
import { initialsOf } from '@/components/espace/EspaceParts'
import { adminCommon, adminListingStatusLabels } from '@/lib/copy/admin'
import { listingStatusOf } from '@/lib/copy/listing-statuses'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

const TINTS = ['', a.tint1, a.tint2, a.tint3]

/** Initiales sur une teinte stable (dérivée de la clé). */
export function AdminAvatar({ name, seed, large = false }: { name: string | null | undefined; seed: string; large?: boolean }) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return (
    <span className={`${a.avatar} ${TINTS[hash % TINTS.length]} ${large ? a.avatarL : ''}`} aria-hidden="true">
      {initialsOf(name) || '?'}
    </span>
  )
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className={`${shop.icon} ${shop.iconS}`} aria-hidden="true">
      <path d="M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm2 9-3.5-3.5" />
    </svg>
  )
}

/** Recherche en GET : garde les autres paramètres de la liste. */
export function AdminSearch({
  defaultValue,
  placeholder,
  hidden = {},
}: {
  defaultValue?: string
  placeholder: string
  hidden?: Record<string, string | undefined>
}) {
  return (
    <form method="GET" role="search" className={`${shop.search} ${a.listSearch}`}>
      <SearchIcon />
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input name="search" defaultValue={defaultValue} placeholder={placeholder} aria-label={adminCommon.searchLabel} />
    </form>
  )
}

export function FilterChips({
  items,
}: {
  items: { href: string; label: string; count?: number; on: boolean }[]
}) {
  return (
    <nav className={a.filters} aria-label={adminCommon.filtersLabel}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`${shop.chip} ${a.filter}`}
          aria-pressed={item.on}
          aria-current={item.on ? 'page' : undefined}
        >
          {item.label}
          {item.count !== undefined && item.count > 0 && <span className={a.chipCount}>{item.count}</span>}
        </Link>
      ))}
    </nav>
  )
}

/** Pagination existante (25, 50, 100 par page), au style de la refonte. */
export function AdminPager({
  page,
  pageSize,
  total,
  href,
}: {
  page: number
  pageSize: number
  total: number
  href: (overrides: Record<string, string>) => string
}) {
  if (total === 0) return null
  const pages = Math.ceil(total / pageSize)
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const first = Math.max(1, Math.min(page - 2, pages - 4))
  const numbers = Array.from({ length: Math.min(pages, 5) }, (_, i) => first + i)
  const p = adminCommon.pagination
  return (
    <nav className={a.pager} aria-label={p.label}>
      <span className={a.pagerGroup}>
        {[25, 50, 100].map((size) => (
          <Link
            key={size}
            href={href({ pageSize: String(size), page: '1' })}
            className={a.pageLink}
            aria-current={size === pageSize ? 'page' : undefined}
          >
            {size}
          </Link>
        ))}
        <span>{p.perPage}</span>
      </span>
      <span>{p.range(from, to, total)}</span>
      {pages > 1 && (
        <span className={a.pagerGroup}>
          {page > 1 && (
            <Link href={href({ page: String(page - 1) })} className={a.pageLink} aria-label={p.prev}>
              ‹
            </Link>
          )}
          {numbers.map((n) => (
            <Link
              key={n}
              href={href({ page: String(n) })}
              className={a.pageLink}
              aria-current={n === page ? 'page' : undefined}
              aria-label={p.page(n)}
            >
              {n}
            </Link>
          ))}
          {page < pages && (
            <Link href={href({ page: String(page + 1) })} className={a.pageLink} aria-label={p.next}>
              ›
            </Link>
          )}
        </span>
      )}
    </nav>
  )
}

/** Badge d'une annonce : statuts du bloc 8, puis statuts de modération. */
export function listingStatusBadge(status: string) {
  const known = listingStatusOf(status)
  const label = known?.label ?? adminListingStatusLabels[status] ?? status
  const tone =
    status === 'active'
      ? shop.badgeOk
      : status === 'reserved'
        ? shop.badgeGold
        : status === 'sold'
          ? shop.badgeSold
          : status === 'suspended' || status === 'banned'
            ? a.badgeDanger
            : ''
  return { label, tone }
}

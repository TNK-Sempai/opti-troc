'use client'

import { useCallback, useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { usePathname } from '@/i18n/navigation'
import { espaceTabs } from '@/lib/copy/espace'
import e from './espace.module.css'

interface EspaceTabsProps {
  /** Annonces du membre (tous statuts). */
  listings: number
  /** Recherches actives du membre. */
  wanted: number
  isAdmin: boolean
}

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === '/dashboard'
  return pathname === href || pathname.startsWith(href + '/')
}

/**
 * Onglets de l'espace. Les pastilles sont des nombres réels et disparaissent
 * à zéro. Les messages non lus viennent de la route existante, rafraîchie
 * comme dans l'en-tête du site.
 */
export function EspaceTabs({ listings, wanted, isAdmin }: EspaceTabsProps) {
  const pathname = usePathname()
  const [unread, setUnread] = useState(0)

  const fetchUnread = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations/unread-count', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setUnread(data.count || 0)
      }
    } catch {}
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUnread()
    const interval = setInterval(fetchUnread, 30000)
    return () => clearInterval(interval)
  }, [fetchUnread])

  const counts: Record<string, number> = { annonces: listings, messages: unread, recherches: wanted }

  return (
    <div className={e.tabsBar}>
      <nav className={e.tabsIn} aria-label={espaceTabs.navLabel}>
        {espaceTabs.items.map((tab) => {
          const on = isActive(pathname, tab.href)
          const n = counts[tab.id] ?? 0
          return (
            <Link
              key={tab.id}
              href={tab.href}
              className={`${e.tab} ${on ? e.tabOn : ''}`}
              aria-current={on ? 'page' : undefined}
              aria-label={n > 0 ? espaceTabs.withCount(tab.label, n) : undefined}
            >
              {tab.label}
              {n > 0 && (
                <span className={e.tabCount} aria-hidden="true">
                  {n > 99 ? '99+' : n}
                </span>
              )}
            </Link>
          )
        })}
        {isAdmin && (
          <Link href={espaceTabs.admin.href} className={`${e.tab} ${e.tabAdmin}`}>
            {espaceTabs.admin.label}
          </Link>
        )}
      </nav>
    </div>
  )
}

'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { adminNav } from '@/lib/copy/admin'
import a from './admin.module.css'

interface AdminNavProps {
  /** Comptes en attente de validation (status = pending). */
  pendingCount: number
  /** Messages de contact non traités (status = new). */
  newMessages: number
}

function isActive(pathname: string, href: string) {
  if (href === '/admin') return pathname === '/admin'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Barre du haut de l'administration : symbole, onglets avec nombres réels, retour au site. */
export function AdminNav({ pendingCount, newMessages }: AdminNavProps) {
  const pathname = usePathname()
  const counts: Record<string, number> = { dossiers: pendingCount, messages: newMessages }

  return (
    <header className={a.bar}>
      <div className={a.barIn}>
        <Link href="/admin" className={a.brand} aria-label={adminNav.homeLabel}>
          <span className={a.brandMark}>
            <Image src="/opti-troc-symbole-rond.png" alt="" fill sizes="40px" priority />
          </span>
          {adminNav.brand}
        </Link>
        <nav className={a.tabs} aria-label={adminNav.navLabel}>
          {adminNav.tabs.map((tab) => {
            const on = isActive(pathname, tab.href)
            const n = counts[tab.id] ?? 0
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`${a.tab} ${on ? a.tabOn : ''}`}
                aria-current={on ? 'page' : undefined}
                aria-label={n > 0 ? adminNav.withCount(tab.label, n) : undefined}
              >
                {tab.label}
                {n > 0 && (
                  <span className={a.tabCount} aria-hidden="true">
                    {n > 99 ? '99+' : n}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
        <Link href={adminNav.back.href} className={a.back}>
          {adminNav.back.label}
        </Link>
      </div>
    </header>
  )
}

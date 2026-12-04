'use client'

import { useState, useEffect, useCallback } from 'react'
import { usePathname } from '@/i18n/navigation'
import { LocaleSwitcher } from '@/components/layout/LocaleSwitcher'
import { Link } from "@/i18n/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { LayoutDashboard, Package, Search, Mail, Home, PlusCircle, User } from "lucide-react"
import { LogoutButton } from "@/components/auth/LogoutButton"
import { useTranslations } from "next-intl"
import { useCopy } from "@/i18n/use-copy"
import { isLinkAvailable } from "@/lib/site"

interface HeaderClientProps {
  user: any
  profile: any
}

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + '/')
}

function formatUnread(count: number) {
  return count > 9 ? '9+' : String(count)
}

/** Mots ignorés pour les initiales, seulement s'il reste au moins deux mots. */
const INITIALS_IGNORED_WORDS = new Set([
  'optique', 'opticien', 'opticiens', 'sarl', 'srl', 'sprl', 'sas', 'bv',
])

/**
 * Initiales du nom de l'entreprise : première lettre des deux premiers mots.
 * "Optique Delvaux" donne "OD", "Les Lunettes de Marc SRL" donne "LL".
 */
function companyInitials(companyName: string | null | undefined): string {
  const words = (companyName ?? '')
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+/u, ''))
    .filter(Boolean)
  const kept = words.filter((word) => !INITIALS_IGNORED_WORDS.has(word.toLowerCase()))
  const source = kept.length >= 2 ? kept : words
  return source
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}

export function HeaderClient({ user, profile }: HeaderClientProps) {
  const { brandCopy, headerCopy } = useCopy("common")
  const t = useTranslations("common")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const pathname = usePathname()

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return
    try {
      const res = await fetch('/api/conversations/unread-count', { credentials: 'include' })
      if (res.ok) {
        const data = await res.json()
        setUnreadCount(data.count || 0)
      }
    } catch {}
  }, [user])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [fetchUnreadCount])

  // Le profil peut être absent (ligne user_profiles manquante) alors que la
  // session est valide : on ne conditionne plus l'état connecté à sa présence.
  const displayName = profile?.company_name ?? profile?.first_name ?? user?.email
  // Entreprise d'abord ; sinon prénom et nom, puis e-mail (comportement d'origine).
  const initials =
    companyInitials(profile?.company_name) ||
    `${profile?.first_name?.[0] ?? ''}${profile?.last_name?.[0] ?? ''}` ||
    user?.email?.[0]?.toUpperCase() ||
    '?'

  // Les routes pas encore créées (Tarifs) sont filtrées : voir PENDING_ROUTES
  // dans lib/site.ts pour les réactiver.
  const navLinks = (user ? headerCopy.memberLinks : headerCopy.publicLinks).filter(isLinkAvailable)
  const closeMenu = () => setMobileMenuOpen(false)
  // Espace membre : le rond aux initiales porte l'état actif (anneau doré).
  const inSpace = isActivePath(pathname, '/dashboard')
  const { account } = headerCopy

  const panelLinkClass = (active: boolean) =>
    `flex items-center gap-3 px-3 min-h-11 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-gold ${
      active ? 'bg-pine-teal/10 text-pine-teal' : 'hover:bg-dust-grey/50 text-dark-grey'
    }`

  return (
    <header className="ot-nb">
      <div className="ot-nb-in">
        {/* Logo */}
        <Link href="/" className="ot-nb-logo" aria-label={brandCopy.homeLabel}>
          <span className="ot-logo-img">
            <Image src="/opti-troc-symbole-rond.png" alt="" fill sizes="28px" priority />
          </span>
          {brandCopy.name}
        </Link>

        {/* Navigation (bureau) */}
        <nav className="ot-nb-links" aria-label={headerCopy.navLabel}>
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActivePath(pathname, link.href) ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="ot-nb-act">
          <LocaleSwitcher className="ot-nb-wide" />
          <Link href={headerCopy.search.href} className="ot-nb-icon" aria-label={headerCopy.search.label}>
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>

          {user ? (
            <>
              <Link
                href={headerCopy.messages.href}
                className="ot-nb-icon"
                aria-label={t("headerCopy.messagesWithUnread", { count: unreadCount })}
              >
                <span className="ot-nb-icon-inner">
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M4 5h16v11H9l-5 4z" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="ot-nb-dot" aria-hidden="true">{formatUnread(unreadCount)}</span>
                  )}
                </span>
              </Link>

              <Link href={headerCopy.publish.href} className="ot-nb-pill ot-nb-wide">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {headerCopy.publish.label}
              </Link>

              {/* Menu du compte */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className={`ot-nb-avatar ot-nb-wide ${inSpace ? 'ot-nb-avatar-on' : ''}`}
                    aria-label={t("headerCopy.accountMenu", { name: displayName ?? '' })}
                    data-active={inSpace ? 'true' : undefined}
                  >
                    <span>{initials}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-3 py-2 border-b border-light-grey">
                    <p className="text-sm font-semibold text-charcoal break-words">{displayName}</p>
                    <p className="text-xs text-medium-grey break-all">{user.email}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href={account.dashboard.href} className="cursor-pointer">
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      {account.dashboard.label}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={account.listings.href} className="cursor-pointer">
                      <Package className="w-4 h-4 mr-2" />
                      {account.listings.label}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={account.messages.href} className="cursor-pointer flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Mail className="w-4 h-4 mr-2" />
                        {account.messages.label}
                      </span>
                      {unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] bg-pine-teal text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                          {formatUnread(unreadCount)}
                        </span>
                      )}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={account.wanted.href} className="cursor-pointer">
                      <Search className="w-4 h-4 mr-2" />
                      {account.wanted.label}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={account.profile.href} className="cursor-pointer">
                      <User className="w-4 h-4 mr-2" />
                      {account.profile.label}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <LogoutButton />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Link href={headerCopy.login.href} className="ot-nb-text ot-nb-wide">
                {headerCopy.login.label}
              </Link>
              <Link href={headerCopy.register.href} className="ot-nb-pill">
                {headerCopy.register.label}
              </Link>
            </>
          )}

          {/* Panneau latéral (sous 1060 px) */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button type="button" className="ot-nb-icon ot-nb-menu" aria-label={headerCopy.openMenu}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path d="M4 8h16M4 16h16" />
                </svg>
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-off-white overflow-y-auto">
              <SheetHeader className="mb-2">
                <SheetTitle className="flex items-center gap-2.5 font-display text-base font-semibold text-charcoal">
                  <span className="ot-logo-img">
                    <Image src="/opti-troc-symbole-rond.png" alt="" fill sizes="28px" />
                  </span>
                  {brandCopy.name}
                </SheetTitle>
              </SheetHeader>

              <nav className="space-y-1 px-4" aria-label={headerCopy.panelTitle}>
                <Link
                  href={headerCopy.home.href}
                  onClick={closeMenu}
                  aria-current={pathname === '/' ? 'page' : undefined}
                  className={panelLinkClass(pathname === '/')}
                >
                  <Home className="w-5 h-5" />
                  {headerCopy.home.label}
                </Link>
                {navLinks.map((link) => {
                  const active = isActivePath(pathname, link.href)
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={closeMenu}
                      aria-current={active ? 'page' : undefined}
                      className={panelLinkClass(active)}
                    >
                      {link.label}
                    </Link>
                  )
                })}
              </nav>

              {!user && (
                <div className="ot-panel-small mx-4 pt-4 border-t border-light-grey">
                  <Button asChild variant="outline" className="w-full h-11 border-light-grey">
                    <Link href={headerCopy.login.href} onClick={closeMenu}>
                      {headerCopy.login.label}
                    </Link>
                  </Button>
                </div>
              )}

              {user && (
                <div className="mx-4 pt-4 border-t border-light-grey">
                  <div className="px-3 py-3 bg-dust-grey/50 rounded-md mb-4">
                    <p className="text-sm font-semibold text-charcoal break-words">{displayName}</p>
                    <p className="text-xs text-medium-grey break-all">{user.email}</p>
                  </div>
                  <div className="ot-panel-small">
                    <Button asChild className="w-full h-11 bg-gold hover:bg-gold-hover text-[#1d1d1f] font-medium mb-3">
                      <Link href={headerCopy.publish.href} onClick={closeMenu}>
                        <PlusCircle className="w-4 h-4 mr-2" />
                        {headerCopy.publish.label}
                      </Link>
                    </Button>
                  </div>
                  <nav className="space-y-1" aria-label={brandCopy.name}>
                    {(
                      [
                        [account.dashboard, LayoutDashboard],
                        [account.listings, Package],
                        [account.messages, Mail],
                        [account.wanted, Search],
                        [account.profile, User],
                      ] as const
                    ).map(([link, IconCmp]) => {
                      const active =
                        link.href === account.dashboard.href ? pathname === link.href : isActivePath(pathname, link.href)
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={closeMenu}
                          aria-current={active ? 'page' : undefined}
                          className={`${panelLinkClass(active)} justify-between`}
                        >
                          <span className="flex items-center gap-3">
                            <IconCmp className="w-5 h-5 text-medium-grey" />
                            {link.label}
                          </span>
                          {link.href === account.messages.href && unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] bg-pine-teal text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                              {formatUnread(unreadCount)}
                            </span>
                          )}
                        </Link>
                      )
                    })}
                  </nav>
                  <div className="ot-panel-small mt-3 pt-3 border-t border-light-grey">
                    <LogoutButton />
                  </div>
                </div>
              )}
              <LocaleSwitcher
                variant="list"
                className="mx-4 mt-4 pt-4 border-t border-light-grey"
                itemClassName={panelLinkClass}
              />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

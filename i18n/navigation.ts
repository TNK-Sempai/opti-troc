import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing'

/**
 * Navigation qui garde la langue de l'adresse : Link, useRouter et
 * usePathname (chemin sans préfixe de langue), redirect et getPathname.
 * À utiliser partout sauf dans l'admin, qui reste en français hors du
 * routage des langues (next/link et next/navigation y suffisent).
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)

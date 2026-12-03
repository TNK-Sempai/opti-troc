/**
 * Référencement (bloc 14) : adresse du site, modèle de titre, métadonnées
 * d'une page (titre, description, adresse canonique, Open Graph) et règles
 * d'indexation. Les textes sont dans lib/copy/seo.ts.
 *
 * Pas d'image de partage pour l'instant (elles viendront dans un bloc suivant).
 */
import type { Metadata } from 'next'
import { seoCopy } from '@/lib/copy/seo'

/** Adresse publique de référence (www), utilisée pour toutes les canoniques. */
export const SITE_URL = 'https://www.opti-troc.com'

/** Pages jamais indexées ni suivies (espace, admin, parcours de compte). */
export const NO_INDEX: Metadata['robots'] = { index: false, follow: false }

/** Préfixes exclus de l'indexation (robots.txt et balise noindex). */
export const PRIVATE_PREFIXES = [
  '/dashboard',
  '/admin',
  '/onboarding',
  '/inscription',
  '/auth',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/api',
] as const

/**
 * Métadonnées d'une page publique : titre (complété par le modèle
 * « %s · Opti-Troc »), description, canonique sans paramètre de suivi, et
 * Open Graph / Twitter cohérents.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  robots,
}: {
  title: string
  description: string
  /** Chemin canonique, avec ses seuls paramètres utiles (catégorie). */
  path: string
  /** Titre complet, sans le modèle (accueil). */
  absoluteTitle?: boolean
  robots?: Metadata['robots']
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title}${seoCopy.titleSuffix}`
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      siteName: seoCopy.siteName,
      locale: 'fr_BE',
      type: 'website',
      title: fullTitle,
      description,
      url: path,
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description },
    ...(robots ? { robots } : {}),
  }
}

/** Données structurées sérialisées sans risque d'injection HTML. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

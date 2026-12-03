/**
 * Référencement (bloc 14) : adresse du site, modèle de titre, métadonnées
 * d'une page (titre, description, adresse canonique, Open Graph) et règles
 * d'indexation. Les textes sont dans lib/copy/seo.ts.
 *
 * Images de partage : public/og, 1200 x 630. og-defaut sert partout où une
 * page n'a pas la sienne.
 */
import type { Metadata } from 'next'
import { seoCopy } from '@/lib/copy/seo'

/** Adresse publique de référence (www), utilisée pour toutes les canoniques. */
export const SITE_URL = 'https://www.opti-troc.com'

/** Images de partage (Open Graph et Twitter), par page. */
const OG_FILES = {
  defaut: '/og/og-defaut-1200x630.jpg',
  accueil: '/og/og-accueil-1200x630.jpg',
  annonces: '/og/og-annonces-1200x630.jpg',
  recherches: '/og/og-recherches-1200x630.jpg',
  tarifs: '/og/og-tarifs-1200x630.jpg',
  aPropos: '/og/og-a-propos-1200x630.jpg',
  contact: '/og/og-contact-1200x630.jpg',
  inscription: '/og/og-inscription-1200x630.jpg',
} as const

export type OgImageKey = keyof typeof OG_FILES

/** Image de partage : adresse (relative à metadataBase), taille et texte alternatif. */
export function ogImage(key: OgImageKey) {
  return { url: OG_FILES[key], width: 1200, height: 630, alt: seoCopy.ogAlt[key], type: 'image/jpeg' }
}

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
  image = 'defaut',
}: {
  title: string
  description: string
  /** Chemin canonique, avec ses seuls paramètres utiles (catégorie). */
  path: string
  /** Titre complet, sans le modèle (accueil). */
  absoluteTitle?: boolean
  robots?: Metadata['robots']
  /** Image de partage de la page (og-defaut sinon). */
  image?: OgImageKey
}): Metadata {
  const og = ogImage(image)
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
      images: [og],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [og] },
    ...(robots ? { robots } : {}),
  }
}

/** Données structurées sérialisées sans risque d'injection HTML. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

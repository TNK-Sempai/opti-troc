/**
 * Référencement (bloc 14) : adresse du site, modèle de titre, métadonnées
 * d'une page (titre, description, adresse canonique, Open Graph) et règles
 * d'indexation. Les textes sont dans lib/copy/seo.ts.
 *
 * Images de partage : public/og, 1200 x 630. og-defaut sert partout où une
 * page n'a pas la sienne.
 */
import type { Metadata } from 'next'
import type { Messages } from '@/i18n/messages'
import { DEFAULT_LOCALE, INDEXED_LOCALES, OG_LOCALES, isIndexedLocale, localizePath, type AppLocale } from '@/lib/i18n/locales'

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
/** Textes du référencement dans la langue de la page (messages : seo.seoCopy). */
export type SeoCopy = Messages['seo']['seoCopy']

export function ogImage(key: OgImageKey, seo: SeoCopy) {
  return { url: OG_FILES[key], width: 1200, height: 630, alt: seo.ogAlt[key], type: 'image/jpeg' }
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
 * Variantes de langue d'une adresse (hreflang) : une par langue publiée
 * (INDEXED_LOCALES), et x-default vers le français. Vide tant que seul le
 * français est publié (aucune balise ajoutée). Chemins relatifs, complétés
 * par metadataBase (pages) ou SITE_URL (sitemap).
 */
export function languageAlternates(path: string): Record<string, string> | undefined {
  if (INDEXED_LOCALES.length < 2) return undefined
  const languages: Record<string, string> = {}
  for (const locale of INDEXED_LOCALES) languages[locale] = localizePath(path, locale)
  languages['x-default'] = localizePath(path, DEFAULT_LOCALE)
  return languages
}

/**
 * Métadonnées d'une page publique : titre (complété par le modèle
 * « %s · Opti-Troc »), description, canonique sans paramètre de suivi dans
 * la langue de la page, hreflang des trois langues, et Open Graph /
 * Twitter cohérents. En français, canonique et og:url sont inchangés.
 */
export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  robots,
  image = 'defaut',
  locale = DEFAULT_LOCALE,
  seo,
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
  /** Langue de la page (français par défaut). */
  locale?: AppLocale
  /** Textes du référencement dans cette langue (suffixe de titre, nom du site, image). */
  seo: SeoCopy
}): Metadata {
  const og = ogImage(image, seo)
  const fullTitle = absoluteTitle ? title : `${title}${seo.titleSuffix}`
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: localizePath(path, locale),
      ...(languageAlternates(path) ? { languages: languageAlternates(path) } : {}),
    },
    openGraph: {
      siteName: seo.siteName,
      locale: OG_LOCALES[locale],
      type: 'website',
      title: fullTitle,
      description,
      url: localizePath(path, locale),
      images: [og],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [og] },
    // Langue pas encore publiée : accessible mais jamais indexée.
    ...(robots ? { robots } : isIndexedLocale(locale) ? {} : { robots: NO_INDEX }),
  }
}

/** Données structurées sérialisées sans risque d'injection HTML. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

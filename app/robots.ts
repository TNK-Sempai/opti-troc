import type { MetadataRoute } from 'next'
import { PRIVATE_PREFIXES, SITE_URL } from '@/lib/seo'
import { DEFAULT_LOCALE, INDEXED_LOCALES } from '@/lib/i18n/locales'

/** Admin et API n'existent qu'en français (hors du routage des langues). */
const NOT_LOCALIZED = new Set(['/admin', '/api'])

/** robots.txt (bloc 14) : tout est ouvert sauf les pages privées et l'API. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Pages privées, aussi sous le préfixe de chaque langue publiée
        // (/nl/dashboard...). Identique à avant tant que seul le français l'est.
        disallow: [
          ...PRIVATE_PREFIXES.map((p) => `${p}`),
          ...INDEXED_LOCALES.filter((l) => l !== DEFAULT_LOCALE).flatMap((l) =>
            PRIVATE_PREFIXES.filter((p) => !NOT_LOCALIZED.has(p)).map((p) => `/${l}${p}`)
          ),
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

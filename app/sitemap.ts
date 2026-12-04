import type { MetadataRoute } from 'next'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { SITE_URL, languageAlternates } from '@/lib/seo'
import { INDEXED_LOCALES, localizePath } from '@/lib/i18n/locales'
import { PUBLIC_LIST_STATUSES } from '@/lib/copy/listing-statuses'
import { LEGAL_DOC_ORDER, legalDocs } from '@/lib/copy/legal'
import { ITEM_CATEGORY_KEYS } from '@/lib/product-categories'

// Régénéré au plus une fois par heure.
export const revalidate = 3600

/**
 * Plan du site (bloc 14) : pages publiques, catégories de /shop, pages
 * légales, et fiches des annonces en ligne ou réservées. Jamais les fiches
 * vendues (non indexées) ni les pages privées.
 *
 * Langues : une entrée par langue publiée (INDEXED_LOCALES), avec ses
 * variantes (hreflang). Tant que seul le français est publié, le plan est
 * identique à avant (adresses sans préfixe, sans variantes).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Next.js n'échappe pas les adresses : « & » doit devenir « &amp; » dans le XML.
  // Ici, url() garde le chemin français ; withLanguages() produit les langues.
  const escape = (path: string) => `${SITE_URL}${path}`.replace(/&/g, '&amp;')
  const url = (path: string) => path
  const now = new Date()

  /** Une entrée par langue publiée, chacune avec la liste des variantes. */
  function withLanguages(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
    return entries.flatMap((entry) => {
      const path = entry.url
      const alternates = languageAlternates(path)
      const languages = alternates
        ? Object.fromEntries(Object.entries(alternates).map(([lang, p]) => [lang, escape(p)]))
        : undefined
      return INDEXED_LOCALES.map((locale) => ({
        ...entry,
        url: escape(localizePath(path, locale)),
        ...(languages ? { alternates: { languages } } : {}),
      }))
    })
  }

  const pages: MetadataRoute.Sitemap = [
    { url: url('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: url('/shop'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: url('/shop?type=unit'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    { url: url('/shop?type=lot'), lastModified: now, changeFrequency: 'daily', priority: 0.8 },
    ...ITEM_CATEGORY_KEYS.map((key) => ({
      url: url(`/shop?type=item&categorie=${key}`),
      lastModified: now,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    { url: url('/want-to-buy'), lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    { url: url('/tarifs'), changeFrequency: 'monthly', priority: 0.7 },
    { url: url('/about'), changeFrequency: 'monthly', priority: 0.5 },
    { url: url('/contact'), changeFrequency: 'yearly', priority: 0.4 },
    ...LEGAL_DOC_ORDER.map((key) => ({
      url: url(legalDocs[key].href),
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    })),
  ]

  const { data, error } = await supabaseAdmin
    .from('listings')
    .select('id, updated_at, created_at')
    .in('status', [...PUBLIC_LIST_STATUSES])
    .order('updated_at', { ascending: false })
    .limit(10000)
  if (error) logError('sitemap.listings', error)

  const listings: MetadataRoute.Sitemap = (data ?? []).map((l) => ({
    url: url(`/listing/${l.id}`),
    lastModified: l.updated_at ?? l.created_at ?? undefined,
    changeFrequency: 'weekly',
    priority: 0.6,
  }))

  return withLanguages([...pages, ...listings])
}

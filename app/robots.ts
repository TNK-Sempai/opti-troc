import type { MetadataRoute } from 'next'
import { PRIVATE_PREFIXES, SITE_URL } from '@/lib/seo'

/** robots.txt (bloc 14) : tout est ouvert sauf les pages privées et l'API. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: PRIVATE_PREFIXES.map((p) => `${p}`) }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

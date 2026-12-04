import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { currentLocale, getCopy } from '@/i18n/server'

/**
 * pageMetadata() dans la langue de la requête, pour generateMetadata :
 *   export const generateMetadata = () => pageMetadataForRequest({ ... })
 * (un objet `metadata` statique est calculé une seule fois, pour toutes
 * les langues ; generateMetadata l'est à chaque requête).
 */
export async function pageMetadataForRequest(options: Omit<Parameters<typeof pageMetadata>[0], 'locale' | 'seo'>): Promise<Metadata> {
  const locale = await currentLocale()
  const { seoCopy } = await getCopy('seo', locale)
  return pageMetadata({ ...options, locale, seo: seoCopy })
}

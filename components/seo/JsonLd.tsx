import { SITE_URL, jsonLd } from '@/lib/seo'
import { SOCIAL_URLS } from '@/lib/site'
import { currentLocale, getCopy } from '@/i18n/server'
import { localizePath } from '@/lib/i18n/locales'

/** Données structurées (bloc 14), rendues dans le HTML du serveur. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
}

/** Accueil : l'organisation (éditeur Tanuki Corporation) et le site. */
export async function OrganizationJsonLd() {
  const locale = await currentLocale()
  const { seoCopy } = await getCopy('seo', locale)
  const o = seoCopy.organization
  return (
    <JsonLd
      data={[
        {
          '@context': 'https://schema.org',
          '@type': 'Organization',
          '@id': `${SITE_URL}/#organization`,
          name: o.name,
          url: SITE_URL,
          logo: `${SITE_URL}${o.logoPath}`,
          email: o.email,
          sameAs: Object.values(SOCIAL_URLS).filter(Boolean),
          parentOrganization: { '@type': 'Organization', name: o.publisher },
          contactPoint: { '@type': 'ContactPoint', email: o.email, contactType: 'customer support', availableLanguage: ['fr'] },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': `${SITE_URL}/#website`,
          name: seoCopy.siteName,
          url: SITE_URL,
          inLanguage: locale,
          publisher: { '@id': `${SITE_URL}/#organization` },
        },
      ]}
    />
  )
}

/** Fil d'Ariane : liste de [libellé, chemin] ; le dernier élément peut ne pas avoir de lien. */
export async function BreadcrumbJsonLd({ items }: { items: { name: string; path?: string }[] }) {
  // Adresses dans la langue de la page (inchangées en français).
  const locale = await currentLocale()
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          ...(item.path ? { item: `${SITE_URL}${localizePath(item.path, locale)}` } : {}),
        })),
      }}
    />
  )
}

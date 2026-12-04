import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { legalCopy, legalDocs } from '@/lib/copy/legal'
import { CGV_SECTIONS } from '@/lib/legal/cgv-abonnement'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: legalCopy.metaTitle(legalDocs.cgv.title),
  description: seoCopy.legal.cgv,
  path: legalDocs.cgv.href,
})

// Texte juridique (lib/legal/cgv-abonnement.ts) : mot pour mot, ne pas réécrire.
export default function CGVPage() {
  return (
    <LegalDocument
      doc="cgv"
      sections={CGV_SECTIONS.map((section, index) => ({
        // Ancre utilisée par la page Tarifs (/legal/cgv#abonnement) : début des CGV.
        ...(index === 0 ? { id: 'abonnement' } : {}),
        title: section.title,
        children: <LegalMarkdown source={section.markdown} />,
      }))}
    />
  )
}

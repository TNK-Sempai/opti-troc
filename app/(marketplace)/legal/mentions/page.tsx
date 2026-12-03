import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { legalCopy, legalDocs } from '@/lib/copy/legal'
import { contactCopy } from '@/lib/copy/contact'
import { VAT_MENTION } from '@/lib/pricing'

export const metadata: Metadata = pageMetadata({
  title: legalCopy.metaTitle(legalDocs.mentions.title),
  description: seoCopy.legal.mentions,
  path: legalDocs.mentions.href,
})

// Texte juridique : mot pour mot, ne pas réécrire.
export default function MentionsPage() {
  return (
    <LegalDocument
      doc="mentions"
      sections={[
        {
          title: 'Éditeur du site',
          children: (
            <>
              <p><strong>Éditeur :</strong> Tanuki Corporation</p>
              <p><strong>{"Numéro d'entreprise (BCE) :"}</strong> 1037.049.170</p>
              <p><strong>Adresse :</strong> {"Av. de l'indépendance belge 131 (bte 4.02), 1081 Koekelberg (Région de Bruxelles-Capitale), Belgique"}</p>
              <p><strong>E-mail :</strong> contact@opti-troc.com</p>
              <p>
                <strong>Téléphone :</strong> <a href={contactCopy.phone.href}>{contactCopy.phone.value}</a>
              </p>
              <p><strong>TVA :</strong> {VAT_MENTION}</p>
            </>
          ),
        },
        {
          title: 'Responsable de la publication',
          children: <p>Tanuki Corporation</p>,
        },
        {
          title: 'Hébergement',
          children: (
            <>
              <p><strong>Hébergeur :</strong> Vercel Inc.</p>
              <p><strong>Adresse :</strong> 340 S Lemon Ave #4133, Walnut, CA 91789, USA</p>
            </>
          ),
        },
      ]}
    />
  )
}

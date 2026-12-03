import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { legalCopy, legalDocs } from '@/lib/copy/legal'
import { CGV_ABONNEMENT_MARKDOWN, CGV_ABONNEMENT_TITLE } from '@/lib/legal/cgv-abonnement'

export const metadata: Metadata = pageMetadata({
  title: legalCopy.metaTitle(legalDocs.cgv.title),
  description: seoCopy.legal.cgv,
  path: legalDocs.cgv.href,
})

// Texte juridique : mot pour mot, ne pas réécrire.
export default function CGVPage() {
  return (
    <LegalDocument
      doc="cgv"
      sections={[
        {
          title: '1. Objet',
          children: (
            <p>
              Les présentes CGV régissent les transactions entre professionnels sur la plateforme Opti-Troc.
            </p>
          ),
        },
        {
          title: '2. Rôle de la plateforme',
          children: (
            <p>
              Opti-Troc agit en tant qu'intermédiaire technique mettant en relation vendeurs et acheteurs.
              Les transactions sont conclues directement entre professionnels.
            </p>
          ),
        },
        {
          title: '3. Prix et paiement',
          children: (
            <p>
              Les prix sont fixés librement par les vendeurs et affichés en euros HT ou TTC.
              Les modalités de paiement sont définies entre les parties.
            </p>
          ),
        },
        {
          title: '4. Livraison',
          children: (
            <p>
              Les modalités de livraison (délais, frais, mode) sont à convenir entre acheteur et vendeur.
            </p>
          ),
        },
        {
          title: '5. Garanties',
          children: (
            <p>
              Les garanties applicables sont celles prévues par le Code de commerce pour les ventes entre professionnels.
            </p>
          ),
        },
        {
          // Ancre utilisée par la page Tarifs (/legal/cgv#abonnement).
          id: 'abonnement',
          title: CGV_ABONNEMENT_TITLE,
          children: <LegalMarkdown source={CGV_ABONNEMENT_MARKDOWN} />,
        },
      ]}
    />
  )
}

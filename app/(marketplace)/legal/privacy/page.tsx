import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const metadata: Metadata = pageMetadata({
  title: legalCopy.metaTitle(legalDocs.privacy.title),
  description: seoCopy.legal.privacy,
  path: legalDocs.privacy.href,
})

// Texte juridique : mot pour mot, ne pas réécrire.
export default function PrivacyPage() {
  return (
    <LegalDocument
      doc="privacy"
      sections={[
        {
          title: 'Collecte des données',
          children: (
            <>
              <p>Nous collectons les données suivantes :</p>
              <ul>
                <li>Informations d'identification professionnelle (SIRET, raison sociale)</li>
                <li>Coordonnées (email, téléphone, adresse)</li>
                <li>Données de navigation et d'utilisation</li>
              </ul>
            </>
          ),
        },
        {
          title: 'Utilisation des données',
          children: (
            <>
              <p>Vos données sont utilisées pour :</p>
              <ul>
                <li>Gérer votre compte et vos annonces</li>
                <li>Faciliter les transactions entre professionnels</li>
                <li>Améliorer nos services</li>
                <li>Respecter nos obligations légales</li>
              </ul>
            </>
          ),
        },
        {
          title: 'Vos droits',
          children: (
            <>
              <p>Conformément au RGPD, vous disposez des droits suivants :</p>
              <ul>
                <li>Droit d'accès à vos données</li>
                <li>Droit de rectification</li>
                <li>Droit à l'effacement</li>
                <li>Droit à la portabilité</li>
                <li>Droit d'opposition</li>
              </ul>
            </>
          ),
        },
      ]}
    />
  )
}

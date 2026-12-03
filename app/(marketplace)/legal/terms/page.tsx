import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const metadata: Metadata = pageMetadata({
  title: legalCopy.metaTitle(legalDocs.terms.title),
  description: seoCopy.legal.terms,
  path: legalDocs.terms.href,
})

// Texte juridique : mot pour mot, ne pas réécrire.
export default function TermsPage() {
  return (
    <LegalDocument
      doc="terms"
      sections={[
        {
          title: '1. Objet',
          children: (
            <>
              <p>
                Les présentes Conditions Générales d'Utilisation (CGU) régissent l'accès et l'utilisation
                de la plateforme Opti-Troc, marketplace B2B destinée aux professionnels de l'optique.
              </p>
              <p>
                L'utilisation de la plateforme implique l'acceptation pleine et entière des présentes CGU.
              </p>
            </>
          ),
        },
        {
          title: '2. Accès à la plateforme',
          children: (
            <>
              <p>
                La plateforme Opti-Troc est exclusivement réservée aux professionnels de l'optique
                justifiant d'une activité légale et régulière.
              </p>
              <p>
                L'inscription nécessite la fourniture de documents professionnels valides
                (SIRET, Kbis, carte professionnelle).
              </p>
            </>
          ),
        },
        {
          title: '3. Création de compte',
          children: (
            <>
              <p>
                Chaque utilisateur s'engage à fournir des informations exactes, complètes et à jour.
              </p>
              <p>
                Les identifiants de connexion sont personnels et confidentiels. L'utilisateur est
                responsable de leur sécurité.
              </p>
            </>
          ),
        },
        {
          title: '4. Utilisation de la plateforme',
          children: (
            <>
              <p>
                Les utilisateurs s'engagent à :
              </p>
              <ul>
                <li>Respecter les lois et règlements en vigueur</li>
                <li>Publier des annonces conformes et véridiques</li>
                <li>Ne pas porter atteinte aux droits de tiers</li>
                <li>Ne pas détourner la plateforme de son usage</li>
              </ul>
            </>
          ),
        },
        {
          title: '5. Responsabilité',
          children: (
            <>
              <p>
                Opti-Troc agit en tant qu'intermédiaire et ne peut être tenu responsable :
              </p>
              <ul>
                <li>Des transactions effectuées entre professionnels</li>
                <li>De la qualité des produits vendus</li>
                <li>Des litiges entre acheteurs et vendeurs</li>
              </ul>
            </>
          ),
        },
        {
          title: '6. Modification des CGU',
          children: (
            <p>
              Opti-Troc se réserve le droit de modifier les présentes CGU à tout moment.
              Les utilisateurs seront informés de toute modification significative.
            </p>
          ),
        },
      ]}
    />
  )
}

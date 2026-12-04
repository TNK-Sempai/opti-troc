import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: legalCopy.metaTitle(legalDocs.terms.title),
  description: seoCopy.legal.terms,
  path: legalDocs.terms.href,
})

// Texte juridique (textes légaux v2, version du 3 décembre 2026) : mot pour mot, ne pas réécrire.
const SECTIONS: { title: string; markdown: string }[] = [
  {
    title: '1. Objet',
    markdown: `Les présentes conditions générales d'utilisation (CGU) encadrent l'accès à Opti-Troc et son utilisation.
Opti-Troc est une marketplace réservée aux professionnels de l'optique, éditée par Tanuki Corporation (voir les
mentions légales). L'abonnement, son prix et sa résiliation relèvent des conditions générales de vente (CGV). En
créant un compte, le membre accepte les CGU et les CGV.`,
  },
  {
    title: '2. Accès réservé aux professionnels',
    markdown: `- Opti-Troc est ouvert aux professionnels de l'optique établis en France, en Belgique, aux Pays-Bas et au
  Luxembourg : magasins d'optique et fournisseurs.
- L'inscription demande le numéro d'entreprise (BCE, SIREN ou SIRET, KvK ou RCS selon le pays), un numéro de TVA
  valide et un justificatif d'activité.
- Chaque dossier est vérifié à la main par l'équipe d'Opti-Troc. L'équipe peut demander un complément ou refuser un
  dossier.`,
  },
  {
    title: '3. Compte',
    markdown: `- Le membre fournit des informations exactes et les tient à jour.
- Les identifiants sont personnels. Le membre est responsable de ce qui est fait depuis son compte.
- La raison sociale, le numéro d'entreprise et le numéro de TVA ne se modifient pas depuis le profil : toute
  correction se demande à contact@opti-troc.com.`,
  },
  {
    title: '4. Annonces',
    markdown: `- Catégories acceptées : montures (à l'unité ou en lot), accessoires, produits d'entretien, pièces détachées et
  matériel. Les lentilles de contact ne sont pas acceptées.
- Le membre ne publie que des produits qu'il détient et a le droit de vendre, décrits honnêtement, avec des photos
  réelles.
- Sont interdits : la contrefaçon, les produits volés ou dangereux, les produits périmés, et toute annonce trompeuse.
- Les prix ne sont visibles que des membres abonnés et validés.
- Statuts possibles d'une annonce : brouillon, active, en pause, réservée (visible, mais le vendeur ne peut plus être
  contacté à son sujet), vendue.`,
  },
  {
    title: '5. Recherches',
    markdown: `Un membre peut publier ce qu'il recherche. Il est prévenu quand une annonce correspond. Les autres membres
peuvent lui proposer un produit par la messagerie.`,
  },
  {
    title: '6. Messagerie',
    markdown: `- La messagerie sert aux échanges professionnels entre membres, à propos d'une annonce ou d'une recherche.
- Sont interdits : le démarchage sans rapport avec une annonce, les messages injurieux et la collecte de coordonnées à
  d'autres fins.
- Un message peut être signalé. L'équipe peut lire une conversation signalée pour traiter le signalement.`,
  },
  {
    title: '7. Ventes entre membres',
    markdown: `Les ventes se concluent directement entre membres. Opti-Troc n'est pas partie aux ventes, n'encaisse aucun
fonds et ne garantit ni les produits ni l'exécution des transactions. Le détail figure dans les CGV (rôle de la
plateforme, livraison).`,
  },
  {
    title: '8. Modération, suspension et fermeture',
    markdown: `En cas de manquement aux CGU ou aux CGV, l'équipe peut retirer une annonce, suspendre ou fermer un compte.
Sauf urgence ou fraude, le membre est prévenu par e-mail avec le motif et peut répondre à contact@opti-troc.com.`,
  },
  {
    title: '9. Responsabilité',
    markdown: `Opti-Troc fournit la plateforme avec soin mais sans garantie de disponibilité permanente. Opti-Troc n'est pas
responsable du contenu des annonces et des messages publiés par les membres, ni des litiges entre membres.`,
  },
  {
    title: '10. Données personnelles et cookies',
    markdown: `Voir la politique de confidentialité et la politique des cookies.`,
  },
  {
    title: '11. Modification des CGU',
    markdown: `Opti-Troc peut modifier les CGU. Les membres sont prévenus par e-mail au moins 30 jours avant l'entrée en
vigueur d'une modification importante.`,
  },
  {
    title: '12. Droit applicable et litiges',
    markdown: `Les CGU sont soumises au droit belge. À défaut d'accord amiable, les tribunaux de l'arrondissement judiciaire
de Bruxelles sont compétents.`,
  },
]

export default function TermsPage() {
  return (
    <LegalDocument
      doc="terms"
      sections={SECTIONS.map((section) => ({
        title: section.title,
        children: <LegalMarkdown source={section.markdown} />,
      }))}
    />
  )
}

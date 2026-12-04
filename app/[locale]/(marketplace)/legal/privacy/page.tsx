import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: legalCopy.metaTitle(legalDocs.privacy.title),
  description: seoCopy.legal.privacy,
  path: legalDocs.privacy.href,
})

// Texte juridique (textes légaux v2, version du 3 décembre 2026) : mot pour mot, ne pas réécrire.
const SECTIONS: { title: string; markdown: string }[] = [
  {
    title: '1. Responsable du traitement',
    markdown: `Tanuki Corporation (BCE 1037.049.170), Av. de l'Indépendance Belge 131 (bte 4.02), 1081 Koekelberg, Belgique.
Contact pour toute question sur vos données : contact@opti-troc.com.`,
  },
  {
    title: '2. Données traitées et finalités',
    markdown: `| Données | Pourquoi | Base légale | Durée de conservation |
| --- | --- | --- | --- |
| E-mail, mot de passe (chiffré), nom et téléphone du contact | Compte et connexion | Contrat | Durée du compte, puis 1 an |
| Raison sociale, numéro d'entreprise, numéro de TVA, adresse, horaires | Vérifier le statut professionnel, une offre par numéro de TVA, facturation | Contrat, obligation légale | Durée du compte, puis 1 an ; numéro de TVA lié à une offre : 3 ans |
| Justificatifs d'activité | Vérifier le statut professionnel | Contrat, intérêt légitime (lutte contre la fraude) | 1 an après la fermeture du compte |
| Annonces, photos, recherches | Fonctionnement de la marketplace | Contrat | Durée du compte |
| Messages entre membres, signalements | Messagerie, modération | Contrat, intérêt légitime | Durée du compte ; conversations signalées : 1 an après traitement |
| Abonnement, factures | Paiement et comptabilité | Obligation légale | 7 ans (pièces comptables) |
| Messages du formulaire de contact | Répondre aux demandes | Intérêt légitime | 1 an |
| Date et version des CGV acceptées | Preuve d'acceptation | Intérêt légitime | Durée du compte, puis 5 ans |
| Source d'inscription (lien de salon ou de campagne) | Savoir d'où viennent les inscriptions | Intérêt légitime | Durée du compte |
| Mesure d'audience (pages vues, événements) | Améliorer le site | Consentement | Selon la politique des cookies |
| Mesure publicitaire (Google, Meta) | Mesurer et améliorer les campagnes | Consentement | Selon la politique des cookies |`,
  },
  {
    title: '3. Mesure publicitaire côté serveur (Meta)',
    markdown: `Si vous acceptez les cookies « Publicité », Opti-Troc transmet à Meta, depuis son serveur, trois événements :
inscription, envoi du dossier et abonnement payé. Ces envois contiennent votre e-mail et votre téléphone sous forme
hachée (transformés de façon irréversible, SHA-256), l'adresse IP et le navigateur de la requête, et les identifiants
de cookies Meta s'ils existent. Ils servent à mesurer l'efficacité des publicités. Sans votre accord, rien n'est
envoyé.`,
  },
  {
    title: '4. Prestataires',
    markdown: `| Prestataire | Rôle | Localisation des données |
| --- | --- | --- |
| Supabase | Base de données, comptes | Union européenne (Stockholm) |
| Vercel | Hébergement du site | États-Unis et Union européenne |
| Stripe | Paiement de l'abonnement | Irlande et États-Unis |
| Cloudinary | Photos des annonces et justificatifs (justificatifs en accès privé) | États-Unis |
| Resend | Envoi des e-mails | États-Unis |
| Discord | Notifications internes à l'équipe (inscriptions, signalements) | États-Unis |
| Google (Analytics, Tag Manager, Ads) | Mesure d'audience et publicitaire, avec votre accord | États-Unis |
| Meta (Facebook, Instagram) | Mesure publicitaire, avec votre accord | Irlande et États-Unis |

Les données ne sont jamais vendues. Les autres membres ne voient que ce qui est nécessaire aux échanges : raison
sociale, ville et pays, annonces et messages.`,
  },
  {
    title: '5. Transferts hors Union européenne',
    markdown: `Plusieurs prestataires sont établis aux États-Unis. Les transferts reposent sur le cadre de protection des
données UE-États-Unis (Data Privacy Framework) lorsque le prestataire y adhère, ou sur les clauses contractuelles
types de la Commission européenne.`,
  },
  {
    title: '6. Vos droits',
    markdown: `Vous pouvez demander l'accès à vos données, leur rectification, leur effacement, leur portabilité, la
limitation du traitement, et vous opposer à un traitement fondé sur l'intérêt légitime. Vous pouvez retirer à tout
moment un consentement donné (lien « Modifier mes préférences cookies » en bas de chaque page). Écrivez à
contact@opti-troc.com : réponse sous un mois. Vous pouvez aussi introduire une plainte auprès de l'Autorité de
protection des données (Belgique), www.autoriteprotectiondonnees.be.`,
  },
  {
    title: '7. Sécurité',
    markdown: `Les mots de passe sont chiffrés, les échanges passent en HTTPS, l'accès aux données est limité par des règles
par compte, et les justificatifs ne sont consultables que par l'équipe, par des liens temporaires.`,
  },
]

export default function PrivacyPage() {
  return (
    <LegalDocument
      doc="privacy"
      sections={SECTIONS.map((section) => ({
        title: section.title,
        children: <LegalMarkdown source={section.markdown} />,
      }))}
    />
  )
}

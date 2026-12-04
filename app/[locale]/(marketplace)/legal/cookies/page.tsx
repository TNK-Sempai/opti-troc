import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { seoCopy } from '@/lib/copy/seo'
import { LegalDocument } from '@/components/legal/LegalDocument'
import { LegalMarkdown } from '@/components/legal/LegalMarkdown'
import { legalCopy, legalDocs } from '@/lib/copy/legal'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: legalCopy.metaTitle(legalDocs.cookies.title),
  description: seoCopy.legal.cookies,
  path: legalDocs.cookies.href,
})

// Texte juridique (textes légaux v2, version du 3 décembre 2026) : mot pour mot, ne pas réécrire.
// Noms et durées du tableau vérifiés dans le code : lib/analytics.ts, lib/consent.ts,
// lib/signup-ref.ts, lib/password-reset.ts, PlanSelectionClient et PurchaseTracker, @supabase/ssr (DEFAULT_COOKIE_OPTIONS).
const SECTIONS: { title: string; markdown: string }[] = [
  {
    title: "1. Ce qu'est un cookie",
    markdown: `Un cookie est un petit fichier déposé sur votre appareil par le site. Le site utilise aussi le stockage local
du navigateur, qui fonctionne de la même façon : cette politique couvre les deux.`,
  },
  {
    title: '2. Votre choix',
    markdown: `- Au premier passage, un bandeau vous propose trois boutons : Tout accepter, Tout refuser, Personnaliser.
- Deux catégories sont proposées séparément : « Mesure d'audience » et « Publicité ». Aucun outil de ces catégories
  ne se charge avant votre accord.
- Vous changez d'avis à tout moment avec le lien « Modifier mes préférences cookies », en bas de chaque page. Un
  retrait prend effet tout de suite et supprime les cookies concernés.
- Votre choix est conservé 6 mois, puis le bandeau vous est reproposé.`,
  },
  {
    title: '3. Liste des cookies',
    markdown: `| Nom | Catégorie | Déposé par | À quoi il sert | Durée |
| --- | --- | --- | --- | --- |
| sb-…-auth-token | Nécessaire | Opti-Troc (Supabase) | Garder la session ouverte | 400 jours au plus, supprimé à la déconnexion |
| sb-…-auth-token-code-verifier | Nécessaire | Opti-Troc (Supabase) | Sécuriser le lien de réinitialisation du mot de passe | Jusqu'à l'utilisation du lien |
| ot_password_reset | Nécessaire | Opti-Troc | Autoriser le choix d'un nouveau mot de passe après le lien reçu par e-mail | 15 minutes |
| cookie_consent (stockage local) | Nécessaire | Opti-Troc | Mémoriser votre choix de cookies | 6 mois |
| ot_ads | Nécessaire | Opti-Troc | Indiquer au serveur si vous avez accepté la publicité, pour ne rien envoyer à Meta sans accord | 6 mois au plus, comme votre choix ; supprimé dès que vous retirez votre accord |
| opti-troc:signup-ref (stockage de session) | Nécessaire | Opti-Troc | Retenir le lien d'arrivée (par exemple le salon) jusqu'à l'inscription | Fermeture de l'onglet |
| opti-troc:purchase-event-id, opti-troc:purchase:<identifiant> (stockage de session) | Nécessaire | Opti-Troc | Éviter de compter deux fois le même paiement ; ne contient aucune donnée personnelle et n'est envoyé à personne sans votre accord | Fermeture de l'onglet |
| _ga | Mesure d'audience | Google Analytics | Distinguer les visiteurs | 2 ans |
| _ga_<identifiant> | Mesure d'audience | Google Analytics | Garder l'état de la visite | 2 ans |
| _gcl_au, _gcl_* | Publicité | Google Ads | Mesurer les conversions des annonces Google | 90 jours |
| _fbp | Publicité | Meta | Mesurer les conversions des publicités Meta | 90 jours |
| _fbc | Publicité | Meta | Retenir le clic sur une publicité Meta | 90 jours |

Google Tag Manager ne dépose pas de cookie : il charge les outils ci-dessus, seulement après votre accord. La page de
paiement est hébergée par Stripe, qui y dépose ses propres cookies nécessaires (voir la politique de Stripe).`,
  },
  {
    title: '4. Fournisseurs',
    markdown: `Google Ireland Ltd et Google LLC, Meta Platforms Ireland Ltd. Les données de mesure peuvent être transférées
aux États-Unis (voir la politique de confidentialité, section 5).`,
  },
  {
    title: '5. Régler son navigateur',
    markdown: `Vous pouvez aussi bloquer ou supprimer les cookies dans les réglages de votre navigateur. Bloquer les cookies
nécessaires empêche la connexion.`,
  },
]

export default function CookiesPage() {
  return (
    <LegalDocument
      doc="cookies"
      sections={SECTIONS.map((section) => ({
        title: section.title,
        children: <LegalMarkdown source={section.markdown} />,
      }))}
    />
  )
}

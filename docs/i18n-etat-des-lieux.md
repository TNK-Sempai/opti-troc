# Traductions d'Opti-Troc : état des lieux

Version du 4 décembre 2026. Lecture seule : aucun fichier du code n'a été
modifié pour ce document.

Langues visées : français (langue de référence, actuelle), néerlandais et
anglais en priorité ; allemand, espagnol et italien plus tard.

Chiffres obtenus par recherche dans le code (commit `ff1aaba` et
modifications locales du 4 décembre) et par lecture seule de la base de
production. Les comptages de textes sont des ordres de grandeur.

## Résumé

- **La base est saine** : 19 fichiers `lib/copy/*.ts` regroupent environ
  1 240 textes (3 400 mots). Les valeurs en base sont des clés (`neuf_etiquette`,
  `homme`, `unit`, `active`...), traduites dans le code. Rien n'est à migrer
  en base, sauf le sujet du formulaire de contact.
- **À reprendre avant de traduire** : environ 80 fichiers contiennent encore
  des textes en dur (environ 390 occurrences en français, plus une trentaine
  de messages d'erreur en anglais renvoyés par les routes API), les 11
  e-mails écrits en HTML directement dans les actions, une vingtaine de
  formats de date écrits avec `'fr-FR'`, et le format des prix écrit à la main.
- **Le plus délicat** : les adresses (préfixe de langue combiné au `proxy.ts`
  qui gère déjà la session et les redirections de statut), les textes
  juridiques (environ 4 000 mots, traduction à faire valider), et le
  néerlandais de Belgique face à celui des Pays-Bas.
- **Architecture proposée** : `next-intl`, français à la racine sans préfixe,
  `/nl` et `/en` avec préfixe, adresses non traduites dans un premier temps,
  langue enregistrée dans `user_profiles.locale` pour les e-mails.
- **Volume estimé** : 12 à 20 jours de travail pour le néerlandais et
  l'anglais, hors délais de relecture humaine et de validation juridique.

## 1. Textes de l'interface

### Organisation actuelle

- **`lib/copy/`** : 19 fichiers TypeScript, un par zone du site. Chaque
  fichier exporte des objets de textes (`homeCopy`, `shopCopy`,
  `authCommon`...), parfois des fonctions (pluriels, phrases avec un
  nombre ou une date : `count: (n) => ...`).
- **`lib/product-categories.ts`** : libellés des catégories, types, états,
  champs et exemples des produits (bloc 13). C'est du texte d'interface, à
  traiter comme `lib/copy`.
- **`lib/legal/cgv-abonnement.ts`** : texte des CGV, en Markdown.
- **Pages légales** : textes écrits dans les fichiers `page.tsx` eux-mêmes
  (voir section 3).

| Fichier | Textes (environ) | Mots (environ) |
|---|---|---|
| `lib/copy/espace.ts` | 157 | 400 |
| `lib/copy/admin.ts` | 140 | 323 |
| `lib/copy/auth.ts` | 125 | 339 |
| `lib/product-categories.ts` | 122 | 409 |
| `lib/copy/vendre.ts` | 80 | 189 |
| `lib/copy/home.ts` | 78 | 219 |
| `lib/copy/common.ts` | 68 | 185 |
| `lib/copy/shop.ts` | 68 | 204 |
| `lib/copy/tarifs.ts` | 61 | 252 |
| `lib/copy/wanted.ts` | 60 | 142 |
| `lib/copy/listing.ts` | 49 | 104 |
| `lib/copy/produits.ts` | 47 | 113 |
| `lib/copy/messagerie.ts` | 41 | 103 |
| `lib/copy/notfound.ts` | 26 | 72 |
| `lib/copy/legal.ts` | 21 | 53 |
| `lib/copy/listing-statuses.ts` | 20 | 62 |
| `lib/copy/seo.ts` | 20 | 57 |
| `lib/copy/about.ts` | 19 | 66 |
| `lib/copy/contact.ts` | 18 | 46 |
| `lib/copy/cookies.ts` | 13 | 28 |
| **Total** | **environ 1 240** | **environ 3 400** |

Points à noter pour la traduction :
- certains textes contiennent des montants écrits en dur au lieu de passer
  par `lib/pricing.ts` (par exemple `lib/copy/auth.ts:185` « 129 € par an »,
  `:189` « 10,75 € par mois », « Économisez 51 € ») : à rattacher aux
  constantes avant traduction ;
- les pluriels sont faits à la main (`plural(n, 'message')`) : ils devront
  passer au format ICU (`{count, plural, one {...} other {...}}`), géré par
  `next-intl` ;
- `lib/copy/admin.ts` (environ 320 mots) sert à l'admin, utilisée par
  l'équipe seulement : on peut la laisser en français.

### Textes encore en dur (constat U-07 de l'audit)

L'audit comptait 21 fichiers. Une recherche plus large (chaînes avec accent
ou mots français, hors `lib/copy`, `lib/legal` et pages légales) en trouve
**environ 80 fichiers et 390 occurrences**. Une partie est interne (journaux,
Discord) et n'a pas à être traduite.

**À traduire (vus par les membres) :**

| Fichier | Occurrences | Nature |
|---|---|---|
| `lib/validations/auth.ts` | 32 | messages d'erreur des formulaires (zod) |
| `app/api/stripe/create-checkout-session/route.ts` | 30 | erreurs du paiement affichées |
| `app/actions/users.ts` | 26 | e-mails (validation, refus, suspension, réactivation) et erreurs |
| `app/(dashboard)/dashboard/listings/[id]/edit/actions.ts` | 18 | erreurs de modification d'annonce |
| `app/api/webhooks/stripe/route.ts` | 18 | e-mail de fin d'essai |
| `app/(dashboard)/dashboard/listings/new/actions.ts` | 16 | erreurs de publication |
| `lib/validations/profile.ts` | 14 | erreurs du profil |
| `app/(auth)/onboarding/actions.ts` | 11 | e-mail « dossier reçu » et erreurs |
| `app/(auth)/register/simple-actions.ts` | 9 | erreurs d'inscription |
| `app/(dashboard)/dashboard/profil/actions.ts` | 8 | erreurs du profil |
| `app/(auth)/inscription/plans/PlanSelectionClient.tsx` | 8 | erreurs du choix de formule |
| `lib/launch-offer.ts`, `lib/pricing.ts` | 7 | phrases de l'offre de lancement |
| `app/api/stripe/validate-promo/route.ts` | 5 | erreurs du code promo |
| `components/messages/ContactSellerButton.tsx`, `ContactBuyerButton.tsx` | 8 | messages de la prise de contact |
| `lib/messaging/notify.ts`, `lib/wanted-alerts.ts` | 5 | e-mails de messagerie et d'alerte |
| `components/ui/file-upload.tsx`, `opening-hours-input.tsx`, `product-list-controls.tsx`, `alert.tsx`, `dialog.tsx`, `sheet.tsx` | 10 | composants communs (« Fermer », formats acceptés, jours) |
| `components/brand/CalibreDrawing.tsx` | 3 | légendes du schéma de calibre |
| autres fichiers (1 à 4 occurrences) | environ 60 | boutons, erreurs, aides |

**Messages en anglais renvoyés au navigateur** (environ 30, dans 12 fichiers :
`app/api/conversations/*`, `app/api/admin/*`, `lib/auth-helpers.ts`,
`app/api/wanted-items/[id]/cancel`) : « Unauthorized », « Forbidden - Admin
access required », « Failed to verify user role »... À remplacer par des
codes d'erreur traduits côté interface (constat SEC-12 de l'audit).

**À ne pas traduire (internes) :** `lib/notifications/discord.ts` (25,
notifications à l'équipe), journaux `console.error`, `lib/meta-capi.ts`,
`lib/analytics.ts`, admin.

## 2. E-mails

Tous les e-mails passent par `sendEmail()` (`lib/email.ts`, Resend). Leur
HTML et leur sujet sont écrits **directement dans les actions**, sauf
l'alerte de recherche (sujet dans `lib/copy/wanted.ts`).

| E-mail | Destinataire | Où sont les textes |
|---|---|---|
| Dossier reçu, réponse sous 24 à 48 h | membre | `app/(auth)/onboarding/actions.ts:153` |
| Compte validé, choisissez votre formule | membre | `app/actions/users.ts:176` |
| Compte non validé (refus) | membre | `app/actions/users.ts:316` |
| Compte suspendu | membre | `app/actions/users.ts:451` |
| Compte réactivé | membre | `app/actions/users.ts:579` |
| Annonce suspendue (deux variantes) | membre | `app/(admin)/admin/listings/[id]/actions.ts:63` et `:217` |
| Votre essai se termine le... | membre | `app/api/webhooks/stripe/route.ts:204` |
| Nouveau message sur Opti-Troc | membre | `lib/messaging/notify.ts:76` |
| Une annonce correspond à votre recherche | membre | `lib/wanted-alerts.ts:141` (sujet dans `lib/copy/wanted.ts`) |
| Nouveau message de contact | équipe | `app/actions/contact.ts:36` (reste en français) |
| Réinitialisation du mot de passe | membre | **Supabase Auth** : modèle dans le tableau de bord Supabase, pas dans le code (`app/(auth)/forgot-password/actions.ts:34` déclenche l'envoi) |

Autres envois hors du code :
- **Stripe** : reçus et factures envoyés par Stripe. Leur langue suit la
  langue du client Stripe (`preferred_locales`), aujourd'hui jamais
  renseignée. La page de paiement Stripe suit la langue du navigateur
  (aucun `locale` passé à la session Checkout).
- **Pas d'e-mail de confirmation d'inscription** : le compte est créé déjà
  confirmé (`email_confirm: true`).

**Connaître la langue du destinataire** : aujourd'hui, impossible. Seul
`user_profiles.country` existe (FR, BE, NL, LU), et il ne suffit pas : un
membre belge peut être francophone ou néerlandophone. Proposition en
section 8 : une colonne `user_profiles.locale`, remplie à l'inscription avec
la langue du site au moment de l'inscription, modifiable dans le profil.

Le modèle Supabase de réinitialisation est unique pour tout le projet. Deux
options : un modèle avec conditions sur `{{ .Data.locale }}` (métadonnées
de l'utilisateur, à tenir à jour), ou générer le lien côté serveur
(`auth.admin.generateLink`) et envoyer l'e-mail nous-mêmes par Resend, comme
les autres. La seconde est plus simple à traduire et à maintenir.

## 3. Pages légales

| Page | Source du texte | Mots (environ) |
|---|---|---|
| `/legal/mentions` | `app/(marketplace)/legal/mentions/page.tsx` (JSX) | 290 |
| `/legal/terms` (CGU) | `app/(marketplace)/legal/terms/page.tsx` (Markdown dans la page) | 700 |
| `/legal/cgv` | `lib/legal/cgv-abonnement.ts` (Markdown, 9 sections) | 1 425 |
| `/legal/privacy` | `app/(marketplace)/legal/privacy/page.tsx` (Markdown dans la page) | 800 |
| `/legal/cookies` | `app/(marketplace)/legal/cookies/page.tsx` (Markdown dans la page) | 660 |
| Menu, titres, résumés « En résumé », date de version | `lib/copy/legal.ts` | 53 |

Total environ 3 900 mots. Le rendu passe par `components/legal/LegalMarkdown.tsx`
(Markdown simple) et `LegalDocument.tsx` : il suffira de fournir un texte
par langue.

À décider : quelle version fait foi (en général, le français, avec une
clause dans chaque traduction), et si la version acceptée enregistrée
(`user_profiles.terms_version`, aujourd'hui une date) doit aussi noter la
langue lue.

## 4. SEO

- **Métadonnées** : `pageMetadata()` dans `lib/seo.ts` (titre, description,
  canonique, Open Graph, Twitter), textes dans `lib/copy/seo.ts`. Métadonnées
  par défaut dans `app/layout.tsx`.
- **Langue déclarée** : `<html lang="fr">` en dur (`app/layout.tsx:67`),
  `openGraph.locale: 'fr_BE'` en dur (`app/layout.tsx`, `lib/seo.ts:82`,
  `app/(auth)/register/page.tsx:12`).
- **Canoniques** : `alternates.canonical: path` (`lib/seo.ts:79`). Pas
  d'`alternates.languages` (hreflang).
- **Images de partage** : 8 JPG dans `public/og/`, **avec le texte écrit
  dans l'image en français**. Il faudra 8 images par langue (ou des images
  sans texte). Textes alternatifs dans `lib/copy/seo.ts` (`ogAlt`).
- **JSON-LD** : `components/seo/JsonLd.tsx` (Organization, WebSite avec
  `inLanguage: 'fr'`, BreadcrumbList). Libellés du fil d'Ariane dans
  `lib/copy/seo.ts`.
- **Sitemap** : `app/sitemap.ts`, pages publiques, catégories de /shop,
  pages légales et fiches d'annonces, sans variantes de langue.
- **robots** : `app/robots.ts`, ferme `PRIVATE_PREFIXES` (`/dashboard`,
  `/admin`, `/onboarding`, `/inscription`...). Avec des préfixes de langue,
  ces règles devront aussi couvrir `/nl/dashboard`, `/en/dashboard`, etc.

## 5. Valeurs affichées venant de la base ou de constantes

En base, les valeurs sont des **identifiants**, jamais des libellés, sauf
une exception. C'est le bon modèle pour traduire.

| Valeur | En base | Libellés |
|---|---|---|
| Catégories de l'offre (monture, lot, accessoire, entretien, pièce, matériel) | clés | `lib/product-categories.ts`, `lib/copy/listing.ts` (`listingCategoryLabels`) |
| Types de produit (étuis, cordons, frontofocomètre...) | clés (`item_type`) | `lib/product-categories.ts` |
| États (neuf étiqueté, très bon état, fonctionne à réviser...) | clés (`condition`, `state`) | `lib/copy/vendre.ts`, `lib/copy/listing.ts` (`listingStateLabels`), `lib/product-categories.ts` |
| Usage et genre (vue, solaire, sport ; homme, femme, mixte, enfant) | clés | `lib/copy/vendre.ts`, `lib/copy/listing.ts` |
| Type d'annonce (unité, lot, produit) | clés (`listing_type`) | `lib/copy/listing.ts`, `lib/copy/shop.ts` |
| Statuts d'annonce (brouillon, active, en pause, réservée, vendue) | clés | `lib/copy/listing-statuses.ts`, `lib/copy/admin.ts` |
| Statuts de compte, de message de contact | clés | `lib/copy/admin.ts` (admin, reste en français) |
| Formules et prix (offre de lancement, annuel, mensuel) | constantes `lib/pricing.ts`, `lib/launch-offer.ts` ; identifiants Stripe | `lib/copy/tarifs.ts`, `lib/copy/auth.ts`, `lib/copy/home.ts` |
| Pays (FR, BE, NL, LU) | codes ISO | `lib/copy/auth.ts` (`onboardingCountries`, `companyIdByCountry`), `lib/copy/home.ts` (`countryLabels`), `lib/notifications/discord.ts` |
| Civilité | clés (`mrs`, `mr`) | `lib/copy/espace.ts` |
| Tri de /shop | clés d'adresse | `lib/copy/shop.ts` |
| **Sujet du formulaire de contact** | **libellé français** (« Inscription », « Abonnement »...) | `lib/copy/contact.ts:19` |
| Marques, modèles, références | noms propres (tables `brands`, `models`, `product_references`) | à ne pas traduire |
| Titres, descriptions d'annonces et de recherches, messages | texte libre des membres | à ne pas traduire (contenu des membres) |

Le sujet du contact devra être enregistré sous forme de clé (`signup`,
`subscription`, `listing`, `other`), sinon l'admin recevrait des sujets
dans plusieurs langues.

## 6. Formats

- **Dates** : `toLocaleDateString('fr-FR', ...)` et `toLocaleTimeString('fr-FR', ...)`
  écrits dans une vingtaine d'endroits (`lib/copy/espace.ts`, `listing.ts`,
  `admin.ts`, `wanted.ts`, `components/messaging/MessagingParts.tsx`,
  `components/shop/ShopCard.tsx`, `lib/launch-offer.ts`,
  `app/api/webhooks/stripe/route.ts`, `app/actions/users.ts`...). Fuseau
  `Europe/Paris` fixé à la main dans la plupart. C'est déjà `Intl`, mais avec
  la langue en dur.
- **Prix et nombres** : **écrits à la main**, sans `Intl.NumberFormat` :
  `euros()` dans `lib/copy/home.ts:16` (`toFixed(2).replace('.', ',')` puis
  « € » après), `formatEuros` dans `lib/pricing.ts:28`, pourcentage
  `lib/pricing.ts:33`. Résultat correct en français, faux en anglais
  (« 14,99 € » au lieu de « €14.99 ») et en néerlandais (« € 14,99 »).
- **Tri alphabétique** : `localeCompare(b, 'fr')` (`components/shop/shop-data.ts:269`).

À prévoir : un seul module de formats (`lib/format.ts`) qui prend la langue
en paramètre, ou les fonctions `useFormatter` et `getFormatter` de
`next-intl`.

## 7. Routage

### Structure actuelle

Groupes de routes sans effet sur l'adresse :
- `app/(marketplace)` : accueil, `/shop`, `/listing/[id]`, `/want-to-buy`,
  `/tarifs`, `/about`, `/contact`, `/legal/*` ;
- `app/(auth)` : `/login`, `/register`, `/forgot-password`, `/reset-password`,
  `/onboarding`, `/inscription/plans`, `/inscription/succes`,
  `/inscription/annule` ;
- `app/(dashboard)` : `/dashboard/*` ;
- `app/(admin)` : `/admin/*` ;
- `app/auth/rejected`, `app/auth/suspended`, `app/api/*`, `sitemap.ts`,
  `robots.ts`, `not-found.tsx`.

Les adresses mélangent déjà l'anglais (`/shop`, `/want-to-buy`, `/legal/terms`,
`/about`) et le français (`/tarifs`, `/inscription`, `/dashboard/profil`).

### proxy.ts

Il fait déjà beaucoup : session Supabase (rafraîchissement des cookies),
redirection vers `/login?redirect=...` sans session, puis redirections selon
le statut du compte (`/onboarding`, `/onboarding/pending`,
`/inscription/plans`, `/auth/rejected`, `/auth/suspended`, `/dashboard`),
refus de `/admin` aux non-admins. Les tests se font avec
`pathname.startsWith('/dashboard')`, etc.

### Impact des préfixes de langue

- **proxy.ts** : `next-intl` fournit aussi un intergiciel ; il faut
  **l'enchaîner** avec la logique existante dans le même `proxy.ts` (Next 16
  n'en accepte qu'un). Tous les tests `startsWith('/dashboard')` doivent
  retirer d'abord le préfixe de langue, et toutes les redirections doivent
  le remettre.
- **Liens internes** : environ 70 liens et redirections en dur dans le code
  (`href="/..."`, `redirect('/...')`, `router.push('/...')`), plus les
  `href` de `lib/copy`. À passer par les fonctions de navigation de
  `next-intl` (`Link`, `redirect`, `useRouter` localisés).
- **Adresses construites côté serveur** (e-mails, Stripe, Supabase) :
  `${appUrl}/dashboard/messages`, `/inscription/succes` et
  `/inscription/annule` (Stripe), `/dashboard/profil` (portail Stripe), lien
  de réinitialisation Supabase (`redirectTo`, liste d'adresses autorisées à
  compléter dans Supabase). Elles devront inclure la langue du destinataire.
- **API, webhooks, cron** : `/api/*` sans préfixe, à exclure du
  traitement de langue.
- **Fichiers servis** (`/og/*`, polices, images) : déjà exclus du proxy par
  son `matcher`.

## 8. Architecture proposée (non appliquée)

### Bibliothèque

**`next-intl`** (version 4), conçu pour l'App Router et les Server
Components, compatible Next 16 (`proxy.ts`). Il couvre les messages
(format ICU, pluriels), les formats de date, nombre et prix, la navigation
localisée (`Link`, `redirect`, `usePathname`), les adresses traduites
(`pathnames`) et l'intergiciel de détection.

Textes : soit des fichiers `messages/fr.json`, `nl.json`, `en.json` (format
standard, accepté par les outils et les traducteurs), soit garder des
fichiers TypeScript par langue. Recommandation : **JSON par langue et par
zone** (`messages/fr/shop.json`...), généré une première fois à partir de
`lib/copy`, avec un contrôle des clés manquantes au build.

### Adresses

`app/[locale]/...` avec `localePrefix: 'as-needed'` : **français sans
préfixe** (adresses actuelles inchangées, aucun lien existant cassé),
**`/nl/...` et `/en/...`** avec préfixe. Plus tard `/de`, `/es`, `/it`.

| | Adresses non traduites (`/nl/shop`) | Adresses traduites (`/nl/aanbod`) |
|---|---|---|
| Pour | Simple ; une seule table de routes ; liens des e-mails et redirections faciles ; aucun risque de lien cassé | Mots-clés locaux dans l'adresse (léger avantage SEO) ; adresses plus naturelles pour le visiteur |
| Contre | Adresses en partie anglaises ou françaises pour un néerlandophone | Table de correspondance à tenir pour chaque page et chaque langue ; redirections à prévoir si une traduction change ; plus de risques dans `proxy.ts` et les e-mails |

Recommandation : **adresses non traduites d'abord**. `next-intl` permet de
passer aux adresses traduites plus tard (`pathnames`) sans tout refaire.

L'admin (`/admin`) reste en français, sans préfixe.

### Détection de la langue et sélecteur

- Ordre : langue de l'adresse, puis cookie `NEXT_LOCALE` (choix explicite),
  puis `Accept-Language` **seulement sur une première visite de la racine**.
- Recommandation : pas de redirection automatique imposée. Les robots
  arrivent sans `Accept-Language` et ne doivent pas être renvoyés ailleurs.
  Option prudente : un bandeau discret « Cette page existe en néerlandais »
  plutôt qu'une redirection.
- Sélecteur de langue dans le pied de page et le menu, qui garde la page en
  cours et pose le cookie.
- Le cookie `NEXT_LOCALE` est à ajouter à la politique des cookies
  (nécessaire ou fonctionnel, à trancher).

### hreflang, sitemap, canoniques

- `alternates.languages` dans `pageMetadata()` : `fr-BE` ou `fr`, `nl`, `en`,
  et `x-default` vers le français.
- Canonique : chaque langue pointe vers elle-même, jamais vers le français.
- Sitemap : une entrée par page avec ses variantes (`alternates.languages`,
  pris en charge par `MetadataRoute.Sitemap`).
- `<html lang>` dynamique, `openGraph.locale` par langue (`fr_BE`, `nl_BE`,
  `en_GB`), `inLanguage` du JSON-LD par langue.
- robots : fermer aussi les préfixes privés sous `/nl` et `/en`.
- Fiches d'annonces : le contenu (titre, description) reste dans la langue
  du vendeur ; seule l'interface change. Pour éviter le contenu dupliqué,
  on peut garder les fiches en hreflang complet (l'interface change
  réellement) ; à confirmer au moment du SEO.

### Langue du membre pour les e-mails

- Colonne `user_profiles.locale` (`text`, contrainte `in ('fr','nl','en','de','es','it')`,
  défaut `'fr'`), remplie à l'inscription avec la langue du site, modifiable
  dans le profil.
- Chaque e-mail lit la langue du destinataire et ses textes passent dans
  les fichiers de traduction (fini le HTML écrit dans les actions).
- Client Stripe : `preferred_locales` à la création ; session Checkout :
  `locale` passé selon la langue.
- Formulaire de contact : enregistrer la langue du visiteur avec le message,
  pour répondre dans sa langue.

### GTM, GA4 et Meta

- Ajouter une clé `language` à l'objet poussé dans le `dataLayer`
  (aujourd'hui de forme fixe : `event`, `event_id`, `value`, `currency`,
  `category`) ; variable de couche de données dans GTM ; paramètre
  `language` sur la balise GA4 (et dimension personnalisée) ; paramètre
  personnalisé sur les événements Meta.
- Les chemins vus par GA4 changent (`/nl/shop`) : les rapports par page
  sépareront les langues, ce qui est utile. Les conversions (`sign_up`,
  `purchase`...) gardent leurs noms.
- Conversions API Meta : la langue peut aller dans `custom_data`. Rien
  d'obligatoire.

## 9. Volume de travail et risques

Estimation en jours de travail, hors attente de relecture humaine.

| Étape | Contenu | Volume |
|---|---|---|
| 1. Infrastructure | `next-intl`, `app/[locale]`, enchaînement avec `proxy.ts`, navigation localisée, sélecteur, `<html lang>`, cookie | 2 à 3 jours |
| 2. Extraction | `lib/copy` vers fichiers de traduction (1 240 textes), textes en dur (environ 80 fichiers), erreurs des routes API, pluriels ICU, formats centralisés, sujet du contact en clés | 3 à 5 jours |
| 3. Traduction NL et EN | environ 3 400 mots d'interface par langue, glossaire validé avant ; relecture par un locuteur natif, à décider pour le néerlandais de Belgique ou des Pays-Bas | 2 à 3 jours, plus relecture |
| 4. E-mails | 11 e-mails Resend sortis des actions, colonne `locale`, réinitialisation du mot de passe, Stripe | 1 à 2 jours |
| 5. Légal | environ 3 900 mots par langue ; intégration simple, **traduction à faire valider par un juriste** | 1 jour d'intégration, plus traduction externe |
| 6. SEO | hreflang, canoniques, sitemap, robots, Open Graph, JSON-LD, 16 nouvelles images de partage | 1 à 2 jours |
| 7. Tests | parcours complets dans les trois langues, redirections du proxy, e-mails, paiement | 1 à 2 jours |
| **Total** | | **12 à 20 jours** |

Allemand, espagnol et italien ensuite : surtout de la traduction (étapes 3,
5 et les images), l'infrastructure étant faite.

**Risques :**
- **`proxy.ts`** : deux intergiciels à enchaîner ; une erreur casse les
  redirections de statut (boucles de redirection déjà rencontrées dans le
  projet). C'est l'étape à tester le plus.
- **Liens dans les e-mails, Stripe et Supabase** : un lien sans la bonne
  langue envoie le membre en français ; adresses de retour à ajouter dans
  la liste autorisée de Supabase.
- **Textes juridiques** : une traduction non validée engage la société ;
  prévoir la clause « la version française fait foi ».
- **Néerlandais** : vocabulaire et ton différents entre la Belgique et les
  Pays-Bas ; choisir une variante (ou une relecture belge) dès le glossaire.
- **SEO** : une redirection automatique selon le navigateur peut gêner
  l'indexation ; hreflang mal formé ignoré par Google.
- **Images de partage** : texte en dur dans les JPG.
- **Mise en cache** : les pages publiques mises en cache doivent varier par
  langue (le préfixe d'adresse le garantit ; ne pas compter sur le cookie
  seul).
- **Régressions de texte** : l'extraction touche presque tous les fichiers ;
  le contrôle des clés manquantes au build est indispensable.

## 10. Glossaire métier (à traduire en NL et EN)

Termes relevés dans `lib/copy`, `lib/product-categories.ts` et les textes
légaux. À traduire et valider avant toute traduction de l'interface.

| # | Français | Néerlandais | Anglais |
|---|---|---|---|
| 1 | opticien | | |
| 2 | magasin d'optique | | |
| 3 | fournisseur | | |
| 4 | membre | | |
| 5 | annonce | | |
| 6 | recherche (annonce d'achat) | | |
| 7 | vendeur | | |
| 8 | acheteur | | |
| 9 | monture | | |
| 10 | lot de montures | | |
| 11 | lot | | |
| 12 | déstockage | | |
| 13 | fin de série | | |
| 14 | modèle spécial | | |
| 15 | verres | | |
| 16 | vue (monture de vue) | | |
| 17 | solaire | | |
| 18 | calibre | | |
| 19 | pont | | |
| 20 | branche | | |
| 21 | charnière | | |
| 22 | plaquettes | | |
| 23 | vis | | |
| 24 | étui | | |
| 25 | cordon et chaînette | | |
| 26 | présentoir | | |
| 27 | pièces détachées | | |
| 28 | produit d'entretien | | |
| 29 | accessoire | | |
| 30 | matériel | | |
| 31 | frontofocomètre | | |
| 32 | autoréfractomètre | | |
| 33 | lampe à fente | | |
| 34 | marque | | |
| 35 | référence | | |
| 36 | coloris | | |
| 37 | neuf, étiqueté | | |
| 38 | neuf, sans étiquette | | |
| 39 | très bon état | | |
| 40 | bon état | | |
| 41 | pour pièces | | |
| 42 | brouillon | | |
| 43 | en pause | | |
| 44 | réservée | | |
| 45 | vendue | | |
| 46 | remise en main propre | | |
| 47 | envoi par transporteur | | |
| 48 | messagerie | | |
| 49 | dossier (dossier professionnel) | | |
| 50 | justificatif (Kbis, extrait BCE, KVK, RCS) | | |
| 51 | numéro d'entreprise | | |
| 52 | numéro de TVA | | |
| 53 | raison sociale | | |
| 54 | validation du compte | | |
| 55 | abonnement | | |
| 56 | formule (annuelle, mensuelle) | | |
| 57 | offre de lancement | | |
| 58 | essai (90 jours) | | |
| 59 | résiliation | | |
| 60 | espace membre | | |

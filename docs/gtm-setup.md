# Google Tag Manager, GA4 et Meta : configuration d'Opti-Troc

Ce document décrit ce que le site envoie et ce qui est réglé dans le
conteneur GTM.

## 1. Ce que fait le site

- Le site charge GTM lui-même (`lib/analytics.ts`), et seulement après l'accord
  du visiteur à au moins une catégorie du bandeau cookies. Aucun snippet GTM
  n'est collé dans le code des pages.
- Avant de charger GTM, le site pose le Consent Mode v2 en « refusé » pour
  tout (`analytics_storage`, `ad_storage`, `ad_user_data`,
  `ad_personalization`), puis le met à jour selon le choix du visiteur :
  - « Mesure d'audience » : `analytics_storage` ;
  - « Publicité » : `ad_storage`, `ad_user_data`, `ad_personalization`.
- Un retrait dans le bandeau coupe tout sans recharger la page : le
  consentement repasse à « refusé », et les cookies `_ga*`, `_gcl_*`, `_fbp`
  et `_fbc` sont supprimés.
- Le site pousse dans `dataLayer` des objets de forme fixe :

  ```js
  { event: 'purchase', event_id: '7b1e…', language: 'fr', value: 129, currency: 'EUR' }
  { event: 'publish_listing', event_id: '…', language: 'nl', category: 'monture' }
  ```

  Clés possibles : `event`, `event_id`, `language`, `value`, `currency`,
  `category`. `language` vaut `fr`, `nl` ou `en` (langue de la page) et
  accompagne chaque événement. Pour l'exploiter dans GA4 : variable de couche
  de données `DLV - language`, paramètre `language` sur la balise
  « GA4 - Evenements Opti-Troc », puis dimension personnalisée « language »
  (portée événement) dans GA4.
  Jamais d'e-mail, de nom, de téléphone ni de numéro de TVA.

| Événement | Quand | Paramètres |
|---|---|---|
| `page_view` | Premier affichage (juste après le chargement de GTM), puis chaque changement de page | |
| `ads_page_view` | Rattrapage : la Publicité seule vient d'être acceptée alors que GTM tournait déjà sur la page (pas envoyé à GA4) | |
| `sign_up` | Compte créé | |
| `generate_lead` | Dossier professionnel envoyé | |
| `purchase` | Retour de Stripe, abonnement enregistré | `value`, `currency` |
| `publish_listing` | Annonce publiée | `category` |
| `contact_seller` | Premier message à un vendeur | |
| `publish_search` | Recherche publiée | `category` |

La vue de page automatique de GA4 est désactivée : c'est le site qui envoie
`page_view`, une seule fois par page.

Rattrapage au consentement : si le visiteur accepte une catégorie alors que GTM
tourne déjà sur la page (une autre catégorie était acceptée), la page en cours
n'a pas été vue par les outils qui viennent d'être autorisés. Le site renvoie
alors, une seule fois par page, juste après la mise à jour du consentement :

- `page_view` si la mesure d'audience vient d'être acceptée ;
- sinon `ads_page_view` si seule la publicité vient d'être acceptée, pour ne
  pas compter la page deux fois dans GA4.

Au tout premier accord, rien n'est renvoyé : GTM se charge à ce moment-là et
le `page_view` normal part déjà après la mise à jour du consentement.

## 2. Ce qui est en place dans GTM-K7JKPN3Z (version 5)

### GA4

- **Balise Google** `G-35NBENEDXF` : `send_page_view` = `false`,
  déclencheur « Initialization - All Pages ».
- **Balise « GA4 - Evenements Opti-Troc »** (événement GA4) :
  - nom de l'événement : `{{Event}}` ;
  - paramètres : `event_id`, `value`, `currency`, `category`, lus dans les
    variables ci-dessous.
- **Déclencheur personnalisé** (événement personnalisé, expression régulière) :

  ```
  ^(page_view|sign_up|generate_lead|purchase|publish_listing|contact_seller|publish_search)$
  ```

  `ads_page_view` n'y figure pas : GA4 ne le reçoit pas.
- **Variables de couche de données** : `DLV - event_id`, `DLV - value`,
  `DLV - currency`, `DLV - category`.

### Pixel Meta

Une seule balise HTML personnalisée, « Meta - Pixel et evenements ». Elle
charge le pixel et envoie, pour chaque événement du `dataLayer` :

| Événement du site | Événement Meta |
|---|---|
| `page_view`, `ads_page_view` | `PageView` |
| `sign_up` | `CompleteRegistration` |
| `generate_lead` | `Lead` |
| `contact_seller` | `Contact` |
| `purchase` | `Subscribe`, avec `value` et `currency` |
| `publish_listing`, `publish_search` | `trackCustom` |

- Chaque événement part avec `eventID = {{DLV - event_id}}`.
- Le comptage automatique des changements de page par le pixel est désactivé
  (`fbq.disablePushState = true`) : seul le `page_view` du site compte.
- Consentement supplémentaire requis : `ad_storage` et `ad_user_data`. La
  balise ne se déclenche pas sans accord « Publicité ».

## 3. Conversions API de Meta (côté serveur)

`lib/meta-capi.ts` envoie `CompleteRegistration`, `Lead` et `Subscribe` avec
le même `event_id` que l'événement navigateur (`sign_up`, `generate_lead`,
`purchase`) : Meta garde un seul exemplaire de chaque.

- Il faut `NEXT_PUBLIC_META_PIXEL_ID` et `META_CAPI_ACCESS_TOKEN` sur Vercel.
- Rien n'est envoyé sans le cookie `ot_ads=1`, posé par le bandeau quand
  « Publicité » est accepté.
- Chaque tentative laisse une ligne dans les logs Vercel, préfixée
  `[meta-capi]` (sans donnée personnelle) :
  - `Envoi ignoré : configuration absente` ou
    `Envoi ignoré : pas d'accord Publicité (ot_ads)`, avec l'événement ;
  - `Envoi accepté`, avec l'événement, le code HTTP, `events_received`,
    `fbtrace_id` et `testCode` (code de test joint ou non) ;
  - `Envoi refusé` ou `Envoi échoué` en cas d'erreur.

## 4. Conversions Google Ads (à faire)

À faire : le compte Google Ads n'est pas finalisé, aucune conversion n'est
créée ni importée.

1. Lier Google Ads à la propriété GA4.
2. Dans Google Ads, importer depuis GA4 les événements clés `generate_lead` et
   `purchase`.
3. Plus tard, si besoin : balise de conversion Google Ads native dans GTM,
   sur les mêmes déclencheurs, soumise à `ad_storage`.

## 5. Tester

1. En local, mettre `NEXT_PUBLIC_GTM_ID=GTM-K7JKPN3Z` dans `.env.local`,
   lancer le site (`npm run dev`).
2. Dans GTM, cliquer sur **Prévisualiser** et saisir
   `http://localhost:3000` (ou le port utilisé).
3. Dans l'onglet ouvert : rien ne se charge tant que le bandeau n'a pas de
   réponse. Après « Tout accepter », Tag Assistant se connecte.
4. Vérifier dans Tag Assistant :
   - **Consentement** : « Par défaut » tout refusé, puis « Mise à jour »
     selon le choix ;
   - un seul `page_view` au premier affichage, puis un par navigation ;
   - pour chaque événement, les valeurs de `event_id`, `value`, `currency`,
     `category` dans l'onglet « Couche de données ».
5. Dans GA4 : **Admin > DebugView** montre les événements reçus.
6. Pour la Conversions API : renseigner `META_CAPI_TEST_EVENT_CODE` avec le
   code de l'onglet « Tester les événements » du Gestionnaire d'événements
   Meta, redéployer, puis le vider après les tests. Les logs Vercel
   (`[meta-capi]`) disent si chaque envoi est parti, ignoré ou refusé.

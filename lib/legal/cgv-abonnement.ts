/**
 * Conditions générales de vente, version du 3 décembre 2026 (textes légaux
 * v2). Ne pas réécrire : toute modification passe par Lass.
 *
 * Sections 1 à 6 : section « Abonnement et paiement » recopiée mot pour mot
 * depuis design-ref/cgv-abonnement.md (texte validé par Lass le 1er décembre
 * 2026), avec l'adresse complète en section 1. La partie « Points en attente »
 * du fichier source n'est pas publiée. Sections 7 à 9 : ajoutées en v2.
 */
const CGV_ABONNEMENT_MARKDOWN = `## 1. Éditeur, objet et accès réservé aux professionnels

Opti-Troc est édité et exploité par Tanuki Corporation (BCE 1037.049.170), Av. de l'Indépendance Belge 131 (bte 4.02), 1081 Koekelberg, Belgique, joignable à l'adresse
contact@opti-troc.com.

Opti-Troc met en relation des professionnels de l'optique pour la recherche et la vente de stock ou de modèles
spéciaux. L'abonnement décrit ci-dessous donne accès à la marketplace, à la publication d'annonces et à la
messagerie professionnelle.

L'abonnement est **réservé aux professionnels** établis dans l'Union européenne. En s'inscrivant, le client déclare
agir dans le cadre de son activité professionnelle et fournit un numéro de TVA valide. Le droit de rétractation prévu
en faveur des consommateurs ne s'applique pas. L'accès au service n'est ouvert qu'après validation du dossier par
l'équipe d'Opti-Troc ; le paiement n'est demandé qu'après cette validation.

## 2. Formules et prix

Trois formules sont proposées. Les prix sont exprimés en euros, **TVA non applicable, régime de franchise**.

| Formule | Prix | Essai | Après l'essai |
| --- | --- | --- | --- |
| Offre de lancement | 3 € à la souscription (0 € pour les 50 premiers, dans la limite des places) | 90 jours | 129 € par an, renouvelés chaque année |
| Annuel | 129 € par an | aucun | renouvellement annuel |
| Mensuel | 14,99 € par mois | aucun | renouvellement mensuel |

L'offre de lancement est limitée à 500 places et à **une seule offre par numéro de TVA**. Les 50 premières
souscriptions éligibles bénéficient des 3 € offerts : la carte bancaire est demandée dans tous les cas, aucun montant
n'est débité à la souscription, et 129 € sont prélevés automatiquement à la fin de l'essai, sauf résiliation avant
cette date.

## 3. Paiement, essai et renouvellement

Le paiement se fait par carte bancaire, via le prestataire Stripe, après validation du dossier. Opti-Troc ne conserve
pas les données de carte.

- **Essai de 90 jours** : il démarre à la souscription. Pendant l'essai, l'accès au service est complet.
- **Renouvellement automatique** : l'abonnement se renouvelle à chaque échéance, au tarif de la formule choisie, tant
  qu'il n'est pas résilié.
- **Rappel avant le premier prélèvement** : un e-mail est envoyé avant la fin de l'essai, avec la date et le montant
  du prélèvement et la marche à suivre pour résilier.
- **Échec de paiement** : Stripe retente le paiement et le client est prévenu. Pendant les relances, l'accès est
  maintenu mais la publication de nouvelles annonces est suspendue. Sans régularisation au bout d'un mois,
  l'abonnement est résilié.
- **Authentification bancaire** : un prélèvement peut exiger une validation supplémentaire auprès de la banque du
  client ; son refus équivaut à un échec de paiement.

## 4. Résiliation et remboursement

Le client peut résilier à tout moment depuis son profil (Gérer mon abonnement). La résiliation prend effet à la fin
de la période engagée en cours : la période commencée est due en entier, et l'accès reste ouvert jusqu'à cette date.

**Période.** Une période dure 30 jours à compter du paiement. Pour la formule annuelle, une période correspond à un
douzième de l'année (365 jours divisés par 12, soit environ 30,4 jours), de sorte que les 5 jours restants de l'année
sont répartis sur les 12 périodes.

| Formule | Moment de la résiliation | Remboursement | Accès jusqu'à |
| --- | --- | --- | --- |
| Offre de lancement à 0 € | avant la fin de l'essai | aucun, rien n'a été payé | la fin de l'essai |
| Offre de lancement à 3 € | période 1 (jours 1 à 30) | 2 € | la fin de la période en cours |
| Offre de lancement à 3 € | période 2 (jours 31 à 60) | 1 € | la fin de la période en cours |
| Offre de lancement à 3 € | période 3 (jours 61 à 90) | 0 € | la fin de l'essai |
| Mensuel | à tout moment | aucun | la fin de la période payée |
| Annuel | à tout moment | 10,75 € (129 € divisés par 12) par période complète restante | la fin de la période en cours |

**Exemple annuel.** Un client résilie au jour 40 : la période en cours (jours 31 à 60) est engagée, soit 2 périodes
consommées. Les 10 périodes restantes lui sont remboursées : 10 × 10,75 € = **107,50 €**.

**Procédure.** Le remboursement se demande par écrit à contact@opti-troc.com. Il est effectué dans un délai de
**14 jours calendrier** à compter de la demande, sur le moyen de paiement utilisé. Les frais de traitement de Stripe
ne sont jamais remboursés. Un remboursement ne peut pas dépasser le montant réellement payé, et une offre
promotionnelle ou une gratuité réduit d'autant la base de calcul.

## 5. Une offre par numéro de TVA et fraude

**Une seule offre par numéro de TVA.** Un même numéro de TVA ne peut bénéficier que d'une seule offre promotionnelle,
y compris après une résiliation. Un établissement appartenant à un groupe ou à une enseigne est traité selon son
propre numéro de TVA.

**Fraude.** Le contournement de ces règles, notamment par la création de plusieurs comptes, l'usage d'un numéro de
TVA inexact ou l'utilisation abusive d'une offre, autorise Opti-Troc à suspendre ou à fermer le compte et à résilier
l'abonnement immédiatement, **sans remboursement**.

**Refus ou suspension.** Un dossier refusé avant le paiement n'entraîne aucun débit. Si un compte est refusé ou
suspendu après paiement, hors fraude, l'abonnement est résilié et le remboursement est calculé selon la section 4.

## 6. TVA, facturation, rôle de la plateforme et livraison

**TVA.** Tanuki Corporation relève du régime de franchise de la TVA : aucune TVA n'est facturée sur l'abonnement, et
la mention « TVA non applicable, régime de franchise » figure sur les documents de facturation. Dès l'assujettissement
à la TVA, les prix indiqués seront affichés toutes taxes comprises, sans changement du montant payé par le client.

**Facturation.** Les reçus et factures sont émis par voie électronique. Le client garantit l'exactitude des
informations de facturation, en particulier de son numéro de TVA, et les tient à jour dans son profil.

**Rôle de la plateforme.** Opti-Troc met en relation des professionnels. Opti-Troc n'est pas partie aux ventes
conclues entre opticiens, **n'encaisse et ne détient aucun fonds** lié à ces ventes (pas de séquestre) et ne garantit
ni les annonces, ni la qualité des produits, ni l'exécution des transactions. Les prix, le paiement et la livraison se
règlent directement entre les professionnels concernés.

**Livraison et emballage.** Les professionnels choisissent entre eux le mode de livraison : le vendeur retient le
transporteur et la formule adaptés à sa situation et à la valeur de la vente, et décide de l'assurance ou de la
couverture qui convient. Le matériel optique est fragile et de valeur : le vendeur l'emballe avec soin, le protège
contre les chocs et signale le colis comme fragile. Opti-Troc ne propose ni n'impose de transporteur, n'assure pas les
envois et n'est pas responsable de la perte, du retard ou de la casse. Tout litige de transport se règle entre les
professionnels concernés et le transporteur.

## 7. Données personnelles

Les données nécessaires à l'abonnement (identité de la société, numéro de TVA, données de facturation) sont traitées
comme décrit dans la politique de confidentialité. Les paiements sont traités par Stripe, qui agit comme prestataire
de paiement.

## 8. Modification des CGV

Opti-Troc peut modifier les CGV. Le client est prévenu par e-mail au moins 30 jours avant l'entrée en vigueur. Une
modification de prix ne s'applique qu'à l'échéance suivante, et le client peut résilier avant cette échéance sans
frais. Le client qui poursuit l'abonnement après l'entrée en vigueur accepte la nouvelle version.

## 9. Droit applicable et litiges

Les CGV sont soumises au droit belge. Avant toute action, le client écrit à contact@opti-troc.com pour chercher une
solution amiable. À défaut d'accord dans les 30 jours, les tribunaux de l'arrondissement judiciaire de Bruxelles sont
compétents.
`

export interface CgvSection {
  /** Titre numéroté (« 1. Éditeur, objet... »). */
  title: string
  /** Corps de la section, en Markdown simple (LegalMarkdown). */
  markdown: string
}

/** Les 9 sections des CGV, découpées sur les titres « ## ». */
export const CGV_SECTIONS: CgvSection[] = CGV_ABONNEMENT_MARKDOWN.split(/^## /m)
  .filter((part) => part.trim())
  .map((part) => {
    const [title, ...body] = part.split('\n')
    return { title: title.trim(), markdown: body.join('\n').trim() }
  })
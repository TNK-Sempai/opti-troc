/**
 * Textes de la page Tarifs (/tarifs). Chaque condition a été vérifiée dans
 * le code ou les pages légales ; voir le rapport du bloc 4 pour les points
 * reformulés ou retirés par rapport à la maquette.
 */
import { ANNUAL_PRICE_EUROS, EARLY_BIRD_FEE_EUROS, MONTHLY_PRICE_EUROS, VAT_MENTION } from '@/lib/pricing'
import { SHIPPING_SAFETY_NOTICE } from '@/lib/shipping'
import { CONTACT_EMAIL } from '@/lib/copy/common'
import { euros } from '@/lib/copy/home'

const LAUNCH_TOTAL_PLACES = 500
const LAUNCH_FREE_PLACES = 50
const TRIAL_DAYS = 90
const annualPerMonth = Math.round((ANNUAL_PRICE_EUROS / 12) * 100) / 100
const annualSaving = Math.round(MONTHLY_PRICE_EUROS * 12 - ANNUAL_PRICE_EUROS)

export const tarifsMeta = {
  title: 'Tarifs et conditions | Opti-Troc',
  description:
    'Offre de lancement, annuel ou mensuel : les mêmes fonctionnalités, sans commission. Paiement après validation de votre dossier professionnel.',
} as const

/** Icônes à trait fin (chemins SVG 24 x 24). */
const ICON = {
  building: 'M4 21V5h10v16M14 9h6v12',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  card: 'M3 6h18v13H3zM3 10h18',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  cross: 'M6 6l12 12M18 6 6 18',
  swap: 'M7 7h11l-3-3M17 17H6l3 3',
  message: 'M4 5h16v11H9l-5 4z',
  alert: 'M12 8v5M12 16h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
} as const

export const tarifsCopy = {
  hero: {
    eyebrow: 'Tarifs',
    title: 'Tarifs de l’abonnement opticien : tout le métier, sans commission.',
    lead:
      'Vous payez seulement après la validation de votre dossier. Chaque formule débloque exactement les mêmes fonctionnalités.',
    navLabel: 'Sur cette page',
    nav: [
      { href: '#formules', label: 'Formules' },
      { href: '#inclus', label: 'Ce qui est inclus' },
      { href: '#conditions', label: 'Conditions' },
      { href: '#reglement', label: 'Règlement' },
    ],
  },

  plans: {
    launch: {
      name: 'Offre de lancement',
      badge: `${LAUNCH_TOTAL_PLACES} places`,
      price: euros(EARLY_BIRD_FEE_EUROS),
      unit: `à la souscription, puis ${TRIAL_DAYS} jours d’essai`,
      free: `${euros(EARLY_BIRD_FEE_EUROS)} offerts aux ${LAUNCH_FREE_PLACES} premiers`,
      items: [
        `Puis ${euros(ANNUAL_PRICE_EUROS)} par an, automatiquement`,
        'Prévenu avant le premier prélèvement',
        'Une place par numéro de TVA',
      ],
      places: (count: number) =>
        `Il reste ${count} ${count > 1 ? 'places' : 'place'} sur ${LAUNCH_TOTAL_PLACES}`,
      cta: { href: '/register', label: 'Réserver ma place' },
    },
    annual: {
      name: 'Annuel',
      price: euros(ANNUAL_PRICE_EUROS),
      unit: 'par an',
      items: [
        `Soit ${euros(annualPerMonth)} par mois`,
        `Économisez ${euros(annualSaving)} par rapport au mensuel`,
        'Renouvelé chaque année',
        'Résiliable à tout moment',
      ],
      cta: { href: '/register', label: 'Choisir l’annuel' },
    },
    monthly: {
      name: 'Mensuel',
      price: euros(MONTHLY_PRICE_EUROS),
      unit: 'par mois',
      items: ['Sans engagement', 'Prélevé chaque mois', 'Pour essayer à votre rythme'],
      cta: { href: '/register', label: 'Choisir le mensuel' },
    },
    notes: `${VAT_MENTION} · Carte bancaire demandée dans tous les cas · Paiement de l’abonnement par Stripe`,
  },

  matrix: {
    eyebrow: 'Ce que l’abonnement débloque',
    title: 'Visiteur ou abonné : ce qui change',
    head: { feature: 'Fonctionnalité', visitor: 'Visiteur', member: 'Abonné' },
    included: 'Inclus',
    notIncluded: 'Non inclus',
    rows: [
      { t: 'Parcourir les annonces', d: 'Montures, lots, accessoires et matériel, avec filtres. Prix réservés aux abonnés.', visitor: true },
      { t: 'Voir les recherches de confrères', d: 'Les modèles demandés en ce moment', visitor: true },
      { t: 'Voir les prix', d: 'Sur la liste et sur chaque fiche', visitor: false },
      { t: 'Contacter un vendeur', d: 'Messagerie intégrée, conversation liée à l’annonce', visitor: false },
      { t: 'Publier des annonces à l’unité', d: 'Sans limite de nombre, jusqu’à 5 photos chacune', visitor: false },
      { t: 'Publier des lots de déstockage', d: 'Prix global, vente partielle possible, jusqu’à 10 photos', visitor: false },
      { t: 'Publier vos recherches', d: 'Le modèle qu’un client attend, avec votre budget', visitor: false },
      { t: 'Être prévenu des correspondances par e-mail', d: 'Quand une annonce répond à l’une de vos recherches', visitor: false },
      { t: 'Répondre aux recherches', d: 'Proposer votre stock aux confrères qui cherchent', visitor: false },
      { t: 'Catalogue marques et modèles', d: 'Pour remplir vos annonces sans tout taper', visitor: false },
      { t: 'Entreprise vérifiée', d: 'Mention visible sur la fiche de chacune de vos annonces', visitor: false },
    ],
  },

  conditions: {
    eyebrow: 'Conditions d’utilisation',
    title: 'L’essentiel, en clair',
    lead: 'Ce résumé ne remplace pas les conditions complètes, qui font foi en cas de désaccord.',
    cta: { href: '/legal/cgv', label: 'Lire les CGV complètes' },
    items: [
      {
        icon: ICON.building,
        t: 'Réservé aux professionnels',
        d: 'Opticiens et magasins d’optique enregistrés en France, Belgique, Pays-Bas ou Luxembourg.',
      },
      {
        icon: ICON.shield,
        t: 'Dossier vérifié avant paiement',
        d: 'Numéro d’entreprise et justificatif officiel contrôlés à la main.',
      },
      {
        icon: ICON.card,
        t: 'Une offre de lancement par n° de TVA',
        d: 'L’offre de lancement n’est accordée qu’une fois par numéro de TVA. Les groupes multi-magasins peuvent nous contacter.',
      },
      {
        icon: ICON.clock,
        t: 'Offre de lancement',
        d: `${LAUNCH_TOTAL_PLACES} places au total, dont ${LAUNCH_FREE_PLACES} avec les ${euros(EARLY_BIRD_FEE_EUROS)} offerts. Après ${TRIAL_DAYS} jours d’essai, passage automatique à l’annuel, avec un rappel avant le premier prélèvement.`,
      },
      {
        icon: ICON.cross,
        t: 'Résiliation libre',
        d: 'Depuis Mon profil, à tout moment. La période de 30 jours en cours reste due. Pour la formule annuelle, les périodes complètes restantes sont remboursées sur demande.',
        /** Ancre de la section Abonnement et paiement des CGV. */
        link: { href: '/legal/cgv#abonnement', label: 'Voir les CGV' },
      },
      {
        icon: ICON.swap,
        t: 'Transactions entre membres',
        d: 'Prix, paiement et remise se règlent directement entre vous. Opti-Troc ne prend aucune commission.',
      },
      {
        icon: ICON.message,
        t: 'Données et messages',
        d: 'Votre e-mail et votre téléphone ne sont pas affichés sur le site. Vos annonces montrent le nom de votre entreprise et votre ville.',
      },
      {
        icon: ICON.alert,
        t: 'Fraude avérée',
        d: 'Compte fermé sans remboursement.',
      },
    ],
  },

  rules: {
    eyebrow: 'Règlement intérieur',
    title: 'Neuf règles pour que tout le monde ait envie de revenir.',
    items: [
      { t: 'Des annonces honnêtes', d: 'Photos réelles du produit vendu, état choisi selon la grille commune, défauts décrits.' },
      { t: 'Un prix affiché est un prix tenu', d: 'Le prix publié est celui que vous acceptez. Mettez l’annonce à jour plutôt que de renégocier à la hausse.' },
      { t: 'Uniquement des produits conformes', d: 'Pas de contrefaçon, pas de produit sans marquage CE, pas de dispositif hors du champ de l’optique.' },
      { t: 'Répondre dans les 48 h ouvrées', d: 'Même pour dire non. Un confrère sans réponse est un confrère qui ne revient pas.' },
      { t: 'Un colis bien protégé', d: SHIPPING_SAFETY_NOTICE },
      { t: 'Une vente conclue, une annonce fermée', d: 'Marquez l’annonce comme vendue dès l’accord, pour ne pas faire perdre de temps aux autres.' },
      { t: 'Pas de démarchage dans la messagerie', d: 'La messagerie sert aux annonces et aux recherches, pas à la prospection commerciale ni à la publicité.' },
      { t: 'Courtoisie entre confrères', d: 'Aucun propos insultant, discriminant ou dénigrant envers un membre ou une enseigne.' },
      { t: 'Signaler plutôt que régler seul', d: 'Un abus, une annonce douteuse ou un litige : prévenez-nous, nous examinons les échanges et appliquons ce règlement.' },
    ],
    sanctionsTitle: 'En cas de manquement',
    sanctions: [
      { t: 'Avertissement', d: 'Message de l’équipe avec la règle concernée.' },
      { t: 'Suspension', d: 'Compte suspendu le temps de régulariser.' },
      { t: 'Exclusion', d: 'Compte fermé en cas de récidive ou de faute grave.' },
    ],
    fraud: 'En cas de fraude avérée, le compte est fermé sans remboursement.',
    report: { href: '/contact', label: 'Signaler un abus' },
  },

  final: {
    title: 'Une question avant de vous inscrire ?',
    textBefore: 'Écrivez-nous à ',
    email: CONTACT_EMAIL,
    register: { href: '/register', label: 'Créer un compte pro' },
    contact: { href: '/contact', label: 'Nous contacter' },
  },
} as const

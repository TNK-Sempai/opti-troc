/**
 * Textes de la page d'accueil (français).
 * Source unique : les composants de components/homepage/ n'ont aucun texte en dur.
 */
import {
  ANNUAL_PRICE_EUROS,
  EARLY_BIRD_FEE_EUROS,
  MONTHLY_PRICE_EUROS,
  VAT_MENTION,
} from '@/lib/pricing'

const LAUNCH_TOTAL_PLACES = 500
const LAUNCH_FREE_PLACES = 50

/** Montant en euros à la française : "129 €", "14,99 €", "10,75 €". */
export function euros(amount: number): string {
  const text = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2).replace('.', ',')
  return `${text} €`
}

const annualPerMonth = Math.round((ANNUAL_PRICE_EUROS / 12) * 100) / 100
const annualSaving = Math.round(MONTHLY_PRICE_EUROS * 12 - ANNUAL_PRICE_EUROS)

/** "il reste 1 place", "il reste 312 places". */
function placesText(count: number): string {
  return `${count} ${count > 1 ? 'places' : 'place'}`
}

export const homeMeta = {
  title: 'Opti-Troc : marketplace de déstockage pour opticiens',
  description:
    'Montures, lots et fins de série entre opticiens vérifiés de France et du Benelux. Sans commission, dossier validé à la main avant tout paiement.',
} as const

export const homeHero = {
  kicker: 'Marketplace B2B de déstockage de montures pour opticiens',
  titleLine1: 'Le stock dormant.',
  titleLine2: 'Remis en circulation.',
  lead:
    'Vendez et achetez montures, lots et fins de série entre opticiens vérifiés de France, Belgique, Pays-Bas et Luxembourg. Sans commission.',
  ctaLaunch: { href: '/register', label: 'Réserver ma place' },
  ctaActive: { href: '/shop', label: 'Parcourir les annonces' },
  /** Visiteur connecté, quel que soit l'état de la page. */
  ctaMember: { href: '/dashboard', label: 'Mon espace' },
  how: { href: '#comment', label: 'Comment ça marche' },
  placesBefore: 'Offre de lancement : il reste ',
  placesAfter: (count: number) => ` ${count > 1 ? 'places' : 'place'} sur ${LAUNCH_TOTAL_PLACES}`,
  frameLabel: 'Dessin d’une monture pantos dorée',
  calibre: 'Calibre 50 □ 19 · 145 · verre, pont, branche',
} as const

export const homeSearch = {
  title1: 'Trouvez la monture',
  title2: 'qu’un client attend.',
  action: '/shop',
  param: 'search',
  label: 'Rechercher une marque, un modèle ou une référence',
  placeholder: 'Marque, modèle ou référence',
  submit: 'Rechercher',
  launchHint:
    'Les premières annonces sont en cours de publication. En attendant, publiez une recherche : les confrères qui ont la monture vous écrivent.',
} as const

export const homeTiles = {
  unit: {
    href: '/dashboard/listings/new',
    kicker: 'À l’unité',
    title: 'Une monture. Une annonce. Deux minutes.',
    link: 'Publier une annonce',
    frameLabel: 'Dessin d’une monture rectangulaire noire',
  },
  lots: {
    kicker: 'En lots',
    title: 'Videz un tiroir entier, en une fois.',
    launch: { href: '/dashboard/listings/new', label: 'Publier un lot' },
    active: { href: '/shop?type=lot', label: 'Voir les lots' },
    frameLabel: 'Trois montures rangées sur des étagères',
  },
  wantedLaunch: {
    kicker: 'Recherches de confrères',
    title: 'Un client attend une monture introuvable ?',
    text:
      'Publiez votre recherche avec le calibre et votre budget. Les confrères qui l’ont en stock vous écrivent directement.',
    link: { href: '/want-to-buy', label: 'Comment fonctionnent les recherches' },
    preview: {
      brandLabel: 'Marque et modèle',
      brandValue: 'Lindberg Air Titanium Rim',
      calibreLabel: 'Calibre',
      calibreValue: '52 □ 18',
      budgetLabel: 'Budget maximum',
      budgetValue: '220 €',
      button: 'Publier une recherche',
    },
  },
  wantedActive: {
    kicker: 'Recherches de confrères',
    title: 'Ils cherchent. Vous l’avez peut-être.',
    all: { href: '/want-to-buy', label: 'Toutes les recherches' },
    itemHref: '/want-to-buy',
    upTo: 'jusqu’à ',
    noBudget: 'Budget à discuter',
  },
} as const

export const homeCalibre = {
  kicker: 'Pensé pour le métier',
  title1: 'Le calibre, comme',
  title2: 'gravé sur la branche.',
  lead:
    'Verre, pont, branche : chaque annonce affiche ses cotes, pour savoir tout de suite si la monture convient.',
  lens: 50,
  bridge: 19,
  temple: 145,
} as const

export const homeSteps = {
  kicker: 'Ouverture',
  title: 'Les premières annonces arrivent.',
  lead: 'Opti-Troc ouvre avec ses premiers membres. Trois étapes pour en faire partie.',
  steps: [
    {
      n: '01',
      title: 'Créez votre compte',
      text: 'Numéro de TVA et justificatif professionnel : Kbis, BCE, KVK ou RCS.',
    },
    {
      n: '02',
      title: 'Dossier vérifié',
      text: 'Chaque dossier est contrôlé à la main. Vous payez seulement après validation.',
    },
    {
      n: '03',
      title: 'Publiez et échangez',
      text: 'Annonces à l’unité, lots et recherches. Vous traitez en direct avec vos confrères.',
    },
  ],
} as const

export const homeListings = {
  latestTitle: 'Derniers arrivages.',
  latestAll: { href: '/shop', label: 'Toutes les annonces' },
  soldTitle: 'Vendues récemment.',
  soldBadge: 'Vendue',
  lotBadge: 'Lot',
  lotTitle: (brand: string | null) => (brand ? `Lot ${brand}` : 'Lot de montures'),
  lotSpec: (pieces: number, refs: number) =>
    `${pieces} ${pieces > 1 ? 'pièces' : 'pièce'} · ${refs} réf.`,
  priceHidden: 'Prix réservé aux membres',
  photoMissing: 'Photo à venir',
  /** Mêmes libellés que la liste des annonces (components/shop/ListingCard.tsx). */
  states: {
    neuf_etiquette: 'Neuf',
    neuf_sans_etiquette: 'Comme neuf',
    tres_bon: 'Bon',
    bon: 'Correct',
  } as Record<string, string>,
} as const

/** Pays du demandeur ou du vendeur, quand la ville manque. */
export const countryLabels: Record<string, string> = {
  FR: 'France',
  BE: 'Belgique',
  NL: 'Pays-Bas',
  LU: 'Luxembourg',
  CH: 'Suisse',
}

export const homeTrust = {
  title1: 'Entre professionnels.',
  title2: 'Rien d’autre.',
  items: [
    {
      icon: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
      title: 'Chaque compte vérifié.',
      text: 'Kbis, BCE, KVK ou RCS contrôlé à la main avant toute activation.',
    },
    {
      icon: 'M7 7h11l-3-3M17 17H6l3 3',
      title: 'Vous traitez en direct.',
      text: 'Prix, paiement et remise se règlent entre vous. Zéro commission.',
    },
    {
      icon: 'M4 5h16v11H9l-5 4z',
      title: 'Une messagerie dédiée.',
      text: 'Chaque conversation reste liée à l’annonce ou à la recherche.',
    },
  ],
} as const

export const homePricing = {
  title: 'Un abonnement. Tout est inclus.',
  lead: 'Vous payez seulement une fois votre dossier validé. Aucune commission sur vos ventes.',
  launch: {
    kicker: `Offre de lancement · ${LAUNCH_TOTAL_PLACES} places`,
    price: euros(EARLY_BIRD_FEE_EUROS),
    text: `à la souscription, 90 jours d’essai, puis ${euros(ANNUAL_PRICE_EUROS)} par an.`,
    places: (count: number) => `Il reste ${placesText(count)} sur ${LAUNCH_TOTAL_PLACES}`,
    free: `${euros(EARLY_BIRD_FEE_EUROS)} offerts aux ${LAUNCH_FREE_PLACES} premiers`,
    cta: { href: '/register', label: 'Réserver ma place' },
  },
  annual: {
    kicker: 'Annuel',
    price: euros(ANNUAL_PRICE_EUROS),
    text: `par an, soit ${euros(annualPerMonth)} par mois.`,
    saving: `Économisez ${euros(annualSaving)} par rapport au mensuel`,
    cta: { href: '/register', label: 'Choisir' },
  },
  monthly: {
    kicker: 'Mensuel',
    price: euros(MONTHLY_PRICE_EUROS),
    text: 'par mois, sans engagement.',
    cta: { href: '/register', label: 'Choisir' },
  },
  details: { href: '/tarifs', label: 'Fonctionnalités incluses, conditions et règlement' },
  notes: `${VAT_MENTION}. Carte bancaire demandée dans tous les cas. Une offre de lancement par numéro de TVA.`,
} as const

export const homeFinal = {
  logoAlt: 'Le tanuki d’Opti-Troc',
  title1: 'Votre stock a de la valeur.',
  title2: 'Chez un confrère.',
  cta: { href: '/register', label: 'Créer un compte professionnel' },
  question: { href: '/contact', label: 'Une question ?' },
} as const

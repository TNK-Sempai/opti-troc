/**
 * Textes de l'espace membre (bloc 7) : onglets, aperçu, mes annonces,
 * profil et abonnement, statuts du compte.
 *
 * Les libellés des statuts d'annonce sont dans lib/copy/listing-statuses.ts.
 *
 * Importé aussi par des composants client : pas de lib/launch-offer ici
 * (serveur uniquement). La durée de l'essai est passée en paramètre.
 */
import { ANNUAL_PRICE_EUROS } from '@/lib/pricing'

const plural = (n: number, word: string, many = `${word}s`) => (n > 1 ? many : word)

export const CONTACT_EMAIL = 'contact@opti-troc.com'

/** Lien mailto avec objet et corps encodés. */
export function mailto(subject: string, body = '') {
  const params = [`subject=${encodeURIComponent(subject)}`]
  if (body) params.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${CONTACT_EMAIL}?${params.join('&')}`
}

const PARIS = 'Europe/Paris'

/** "28 février 2027" */
export function longDate(value: string | Date) {
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: PARIS })
}

/** "28 févr. 2027" */
export function shortDate(value: string | Date) {
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: PARIS })
}

function dayKey(d: Date) {
  return d.toLocaleDateString('fr-FR', { timeZone: PARIS })
}

/** Ancienneté en jours entiers. */
export function daysSince(value: string, now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - new Date(value).getTime()) / 86_400_000))
}

export const espaceTabs = {
  navLabel: 'Mon espace',
  items: [
    { id: 'apercu', href: '/dashboard', label: 'Aperçu' },
    { id: 'annonces', href: '/dashboard/listings', label: 'Mes annonces' },
    { id: 'messages', href: '/dashboard/messages', label: 'Messagerie' },
    { id: 'recherches', href: '/dashboard/wanted-items', label: 'Mes recherches' },
    { id: 'profil', href: '/dashboard/profil', label: 'Profil et abonnement' },
  ],
  admin: { href: '/admin', label: 'Panel Admin' },
  /** Nom accessible d'un onglet avec sa pastille. */
  withCount: (label: string, n: number) => `${label}, ${n}`,
} as const

export const espaceCommon = {
  newListing: { href: '/dashboard/listings/new', label: 'Nouvelle annonce' },
  /** Même page, bascule « Un lot » présélectionnée. */
  newLot: { href: '/dashboard/listings/new?type=lot', label: 'Nouveau lot' },
  views: (n: number) => `${n} ${plural(n, 'vue')}`,
  contacts: (n: number) => `${n} ${plural(n, 'contact')}`,
  actions: {
    menu: (title: string) => `Actions sur l'annonce ${title}`,
    view: 'Voir',
    edit: 'Modifier',
    remove: 'Supprimer',
    confirmRemove: 'Êtes-vous sûr de vouloir supprimer cette annonce ?',
  },
  /** Publication relative : mêmes paliers que l'ancienne liste. */
  published: (value: string, now = new Date()) => {
    const days = daysSince(value, now)
    if (days === 0) return "Publiée aujourd'hui"
    if (days === 1) return 'Publiée hier'
    if (days < 7) return `Publiée il y a ${days} jours`
    if (days < 30) return `Publiée il y a ${Math.floor(days / 7)} sem.`
    return `Publiée le ${shortDate(value)}`
  },
  /** Heure d'un message : heure du jour, "Hier", jour de la semaine, puis date. */
  messageWhen: (value: string, now = new Date()) => {
    const d = new Date(value)
    if (dayKey(d) === dayKey(now)) {
      return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: PARIS })
    }
    if (dayKey(d) === dayKey(new Date(now.getTime() - 86_400_000))) return 'Hier'
    if (now.getTime() - d.getTime() < 6 * 86_400_000) {
      const day = d.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: PARIS })
      return day.charAt(0).toUpperCase() + day.slice(1)
    }
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: PARIS })
  },
}

/** Formule et statut d'abonnement (libellés existants du profil et de l'admin). */
export const subscriptionCopy = {
  plans: {
    early_bird: 'Offre de lancement',
    mensuel: 'Mensuel',
    annuel: 'Annuel',
  } as Record<string, string>,
  planFallback: 'Abonnement',
  status: {
    active: 'Actif',
    trialing: "Période d'essai",
    past_due: 'Paiement en retard',
    inactive: 'Inactif',
  } as Record<string, string>,
  noStatus: 'Aucun abonnement',
  manage: 'Gérer la facturation',
  opening: 'Ouverture du portail...',
  portalError: "Erreur lors de l'ouverture du portail",
  subscribe: { href: '/inscription/plans', label: 'Souscrire' },
  day: (n: number) => `Jour ${n}`,
  dayOf: (n: number, total: number) => `Jour ${n} sur ${total}`,
  start: (date: string) => `Début ${shortDate(date)}`,
  annualOn: (date: string) => `Annuel le ${shortDate(date)}`,
  /** Aperçu, offre de lancement en essai. */
  launchNext: (date: string) => `Passe à l'annuel (${ANNUAL_PRICE_EUROS} €) le ${longDate(date)}.`,
  /** Profil, offre de lancement en essai. */
  launchLine: (fee: string, days: number, date: string) =>
    `${fee} · ${days} jours d'essai · passe à l'annuel (${ANNUAL_PRICE_EUROS} €) le ${longDate(date)}`,
  /** Autre essai (texte existant du profil). */
  trialText: (date: string) =>
    `Période d'essai jusqu'au ${longDate(date)}. Ensuite, ${ANNUAL_PRICE_EUROS} euros par an seront prélevés automatiquement. Pour l'éviter, résiliez avant cette date via Gérer la facturation.`,
  pastDue:
    "Votre dernier paiement a échoué. Mettez à jour votre moyen de paiement pour conserver l'accès à la plateforme.",
  currentPlan: 'Formule actuelle',
  portalNote: 'Factures, changement de formule et résiliation passent par le portail de paiement Stripe.',
}

export const overviewCopy = {
  metaTitle: 'Mon espace',
  hello: (name: string | null | undefined) => (name ? `Bonjour ${name}` : 'Bonjour'),
  attention: (n: number) => `${n} ${plural(n, 'chose')} ${n > 1 ? 'demandent' : 'demande'} votre attention.`,
  todo: {
    title: 'À traiter',
    unreadTitle: (n: number) => `${n} ${plural(n, 'message')} non ${plural(n, 'lu')}`,
    unreadSub: (who: string | null, about: string | null) =>
      [who, about ? `au sujet de ${about}` : null].filter(Boolean).join(' ') || null,
    unreadCta: 'Répondre',
    wantedTitle: (name: string, n: number) =>
      `Votre recherche « ${name} » a ${n} ${plural(n, 'correspondance')}`,
    wantedCta: 'Voir',
    staleTitle: (title: string, days: number) => `${title} est en ligne depuis ${days} jours`,
    staleSub: 'Ajuster le prix ou la mettre en pause',
    staleCta: 'Mettre à jour',
  },
  mine: {
    title: 'Mes annonces',
    onlineTab: (n: number) => `En ligne · ${n}`,
    soldTab: (n: number) => `Vendues · ${n}`,
    emptyTitle: 'Aucune annonce en ligne',
    emptyText: 'Publiez une monture, un lot ou un produit pour le proposer aux confrères.',
    emptyCta: 'Publier une annonce',
  },
  messages: {
    title: 'Messages récents',
    all: 'Tout ouvrir',
    empty: 'Aucune conversation pour le moment.',
    unknown: 'Membre Opti-Troc',
  },
  subscription: { title: 'Abonnement' },
  wanted: {
    title: 'Mes recherches',
    add: 'Nouvelle',
    matches: (n: number) => (n > 0 ? `${n} ${plural(n, 'annonce')}` : 'Aucune'),
    empty: "Vous n'avez pas encore de recherche en cours.",
    emptyCta: 'Publier une recherche',
  },
}

export const myListingsCopy = {
  metaTitle: 'Mes annonces',
  title: 'Mes annonces',
  count: (n: number) => `${n} ${plural(n, 'annonce')}`,
  filtersLabel: 'Filtrer par statut',
  searchLabel: 'Chercher dans mes annonces',
  searchPlaceholder: 'Chercher une marque, une référence',
  searchSubmit: 'Chercher',
  columns: { listing: 'Annonce', status: 'Statut', views: 'Vues', contacts: 'Contacts', price: 'Prix' },
  empty: {
    filteredTitle: 'Aucun résultat',
    filteredText: 'Essayez de modifier vos filtres',
    title: 'Aucune annonce',
    text: 'Créez votre première annonce pour commencer',
    cta: 'Créer une annonce',
  },
  pagination: {
    label: 'Pagination',
    perPage: 'par page',
    range: (from: number, to: number, total: number) => `${from}-${to} sur ${total}`,
    prev: 'Page précédente',
    next: 'Page suivante',
  },
  pastDue: {
    title: 'Paiement en retard',
    text: 'Votre paiement est en retard, mettez à jour votre carte pour créer de nouvelles annonces.',
    cta: 'Mettre à jour ma carte',
  },
  inactive: {
    title: 'Abonnement inactif',
    text: 'Renouvelez votre abonnement pour créer de nouvelles annonces.',
    cta: { href: '/inscription/plans', label: 'Renouveler' },
  },
}

export const profileCopy = {
  metaTitle: 'Profil et abonnement',
  verified: 'Entreprise vérifiée',
  memberSince: (date: string) =>
    `Membre depuis ${new Date(date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: PARIS })}`,
  navLabel: 'Sections du profil',
  sections: {
    entreprise: 'Entreprise',
    boutique: 'Boutique',
    abonnement: 'Abonnement',
    securite: 'Sécurité',
  },
  missing: {
    before: 'Votre fiche profil est introuvable. Contactez le support à',
    after: 'en précisant votre adresse email.',
  },
  company: {
    title: 'Entreprise et contact',
    civility: 'Civilité',
    civilities: [
      { value: 'mrs', label: 'Madame' },
      { value: 'mr', label: 'Monsieur' },
    ] as const,
    firstName: 'Prénom',
    firstNamePlaceholder: 'Votre prénom',
    lastName: 'Nom',
    lastNamePlaceholder: 'Votre nom',
    phone: 'Téléphone',
    email: 'E-mail',
    emailNote: 'connexion',
    emailHint: "L'adresse email ne peut pas être modifiée. Contactez le support si nécessaire.",
    companyName: 'Société',
    companyNumber: "N° d'entreprise",
    vat: 'TVA',
    empty: 'Non renseigné',
    locked: 'Les données vérifiées ne se modifient pas ici.',
    requestChange: 'Demander une modification',
    mailSubject: "Modification des données de l'entreprise",
    mailBody: (company: string, vat: string) =>
      `Société : ${company}\nNuméro de TVA : ${vat}\n\nModification souhaitée :\n`,
  },
  shop: {
    title: 'Boutique',
    address: 'Adresse',
    addressPlaceholder: 'Numéro et rue',
    postalCode: 'Code postal',
    city: 'Ville',
    cityPlaceholder: 'Votre ville',
    country: 'Pays',
    countryPlaceholder: 'Sélectionner',
    hours: "Horaires d'ouverture",
    hoursHint: 'Ajoutez vos horaires jour par jour',
    logo: 'Photo de profil / logo',
    logoHint: 'Affichée sur votre profil et vos annonces',
    logoCurrent: 'Photo actuelle',
    logoRemove: 'Supprimer la photo de profil',
    logoDrop: 'Ajouter une photo ou un logo',
    photos: 'Photos de la boutique',
    photosHint: (n: number, max: number) => `Jusqu'à ${max} photos de votre point de vente. ${n}/${max} utilisées.`,
    photoAlt: (i: number) => `Photo de boutique ${i}`,
    photoRemove: (i: number) => `Supprimer la photo ${i}`,
    photosDrop: 'Ajouter des photos',
    dropHint: 'JPG, PNG, WEBP, 5 Mo maximum',
    photosTooMany: (max: number) => `Maximum ${max} photos : supprimez-en avant d'en ajouter.`,
  },
  save: 'Enregistrer',
  saving: 'Enregistrement...',
  saved: 'Vos informations ont été enregistrées.',
  uploadLogo: 'Upload de la photo de profil...',
  uploadPhotos: (n: number) => `Upload des photos (${n})...`,
  maxPhotosError: (max: number) => `Maximum ${max} photos de boutique`,
  error: 'Une erreur est survenue',
  security: {
    title: 'Mot de passe',
    current: 'Mot de passe actuel',
    next: 'Nouveau mot de passe',
    confirm: 'Confirmation',
    hint: 'Au moins 8 caractères, dont une majuscule et un chiffre.',
    submit: 'Changer le mot de passe',
    submitting: 'Modification...',
    success: 'Votre mot de passe a été modifié.',
    currentRequired: 'Saisissez votre mot de passe actuel.',
    wrongCurrent: 'Le mot de passe actuel est incorrect.',
    samePassword: "Le nouveau mot de passe doit être différent de l'ancien.",
    error: "Le mot de passe n'a pas pu être modifié. Réessayez.",
    deleteTitle: 'Supprimer le compte',
    deleteText: 'Pour supprimer votre compte, écrivez-nous.',
    deleteSubject: 'Suppression de compte',
  },
}

/** Statuts du compte : textes existants des pages /auth/rejected et /auth/suspended. */
export const accountStatusCopy = {
  contact: { href: '/contact', label: 'Nous contacter' },
  logout: 'Se déconnecter',
  rejected: {
    metaTitle: 'Compte non validé',
    title: 'Compte non validé',
    lead: "Votre demande d'accès n'a pas pu être acceptée",
    text: "Votre dossier a été examiné par notre équipe et ne correspond pas aux critères d'accès à la plateforme Opti-Troc (réservée aux professionnels de l'optique).",
    infoTitle: 'Vous avez reçu un email',
    infoText: 'Consultez votre boîte mail pour plus de détails sur la décision.',
    contactLine: "Si vous pensez qu'il s'agit d'une erreur, contactez-nous à",
  },
  suspended: {
    metaTitle: 'Compte suspendu',
    title: 'Compte suspendu',
    lead: 'Votre accès à la plateforme a été temporairement suspendu',
    text: 'Votre compte a été suspendu par notre équipe de modération. Cette mesure peut être temporaire selon la nature du problème identifié.',
    infoTitle: 'Contactez le support',
    infoText: "Pour contester cette décision ou obtenir plus d'informations, écrivez-nous.",
    contactLine: 'Contactez-nous à',
  },
}

/** Écrans de blocage de /dashboard/listings/new (textes existants). */
export const newListingGateCopy = {
  notValidated: {
    title: 'Compte non validé',
    text: 'Votre compte doit être validé par un administrateur avant de pouvoir créer des annonces.',
    note: 'Un email vous sera envoyé dès que votre compte sera validé.',
    cta: { href: '/onboarding/pending', label: "Voir l'état de mon dossier" },
  },
  inactive: {
    title: 'Abonnement requis',
    text: "Activez ou renouvelez votre abonnement Opti-Troc pour accéder à la création d'annonces.",
    cta: { href: '/inscription/plans', label: 'Choisir une formule' },
  },
  pastDue: {
    title: 'Paiement en retard',
    text: "Votre paiement est en retard, mettez à jour votre carte pour accéder à nouveau à la création d'annonces.",
    cta: 'Mettre à jour ma carte',
  },
  back: { href: '/dashboard', label: 'Retour au tableau de bord' },
}

/** Détail d'une annonce pour son vendeur (/dashboard/listings/[id]). */
export const listingDetailCopy = {
  back: { href: '/dashboard/listings', label: 'Mes annonces' },
  edit: 'Modifier',
  specsTitle: 'Détails du produit',
  brand: 'Marque',
  model: 'Modèle',
  reference: 'Référence',
  gender: 'Genre',
  category: 'Type',
  state: 'État',
  colorFrame: 'Couleur monture',
  colorLens: 'Couleur verres',
  material: 'Matériau',
  calibre: 'Calibre',
  calibreUnit: ' mm',
  description: 'Description',
  lotItems: (n: number) => `Articles du lot (${n})`,
  lotDescription: 'Description du lot',
  quantity: (n: number) => `x${n}`,
  price: 'Prix',
  views: 'Vues',
  createdOn: 'Créée le',
  handDelivery: 'Remise en main propre possible',
  partialSale: 'Vente partielle acceptée',
  photosEmpty: 'Pas encore de photo',
}

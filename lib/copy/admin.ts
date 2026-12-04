/**
 * Textes de l'administration (bloc 11) : barre du haut, dossiers à valider,
 * utilisateurs, annonces, messages de contact.
 *
 * Importé par des composants client : aucune dépendance serveur ici.
 */
import { formatDate } from '@/lib/format'
import { EARLY_BIRD_FEE_EUROS } from '@/lib/pricing'

/** Pays d'un membre (admin : en français seulement). */
/**
 * Sujets du formulaire de contact, en français (admin, e-mail à l'équipe).
 * Avant la migration 20261205120000_contact_subject_keys.sql, la base
 * contenait les libellés : une ancienne valeur est rendue telle quelle.
 */
export const contactSubjectLabels: Record<string, string> = {
  signup: 'Inscription',
  subscription: 'Abonnement',
  listing: 'Une annonce',
  other: 'Autre',
}

export function contactSubjectLabel(value: string | null | undefined): string {
  return (value && contactSubjectLabels[value]) ?? value ?? ''
}

export const countryLabels: Record<string, string> = {
  FR: 'France',
  BE: 'Belgique',
  NL: 'Pays-Bas',
  LU: 'Luxembourg',
  CH: 'Suisse',
}

const plural = (n: number, word: string, many = `${word}s`) => (n > 1 ? many : word)
// Admin : en français seulement (hors du routage des langues).
/** "12 nov. 2026" */
export function adminShortDate(value: string | Date) {
  return formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' }, 'fr')
}

/** "12 novembre 2026" */
export function adminLongDate(value: string | Date) {
  return formatDate(value, { day: 'numeric', month: 'long', year: 'numeric' }, 'fr')
}

/** Ancienneté courte : "il y a 12 min", "il y a 2 h", "hier", "il y a 3 j", puis la date. */
export function adminSince(value: string, now = new Date()) {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(value).getTime()) / 60_000))
  if (minutes < 60) return `il y a ${Math.max(1, minutes)} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'hier'
  if (days < 30) return `il y a ${days} j`
  return `le ${adminShortDate(value)}`
}

export const adminNav = {
  brand: 'admin',
  homeLabel: "Accueil de l'administration",
  navLabel: 'Administration',
  back: { href: '/dashboard', label: 'Retour au site' },
  tabs: [
    { id: 'dossiers', href: '/admin', label: 'Dossiers' },
    { id: 'users', href: '/admin/users', label: 'Utilisateurs' },
    { id: 'listings', href: '/admin/listings', label: 'Annonces' },
    { id: 'messages', href: '/admin/messages', label: 'Messages' },
  ],
  withCount: (label: string, n: number) => `${label}, ${n}`,
} as const

export const adminCommon = {
  search: 'Rechercher',
  searchLabel: 'Rechercher dans la liste',
  view: 'Voir',
  back: 'Retour',
  notProvided: 'Non renseigné',
  error: (message: string) => `Erreur : ${message}`,
  pagination: {
    label: 'Pagination',
    perPage: 'par page',
    range: (from: number, to: number, total: number) => `${from} à ${to} sur ${total}`,
    prev: 'Page précédente',
    next: 'Page suivante',
    page: (n: number) => `Page ${n}`,
  },
  filtersLabel: 'Filtrer la liste',
}

export const dossiersCopy = {
  metaTitle: 'Dossiers à valider · Administration',
  title: 'Dossiers à valider',
  sub: 'Les plus anciens en premier.',
  listLabel: 'Comptes en attente de validation',
  badge: 'À examiner',
  empty: {
    title: 'Aucun dossier en attente',
    text: 'Les nouveaux dossiers apparaîtront ici dès leur envoi.',
  },
  registered: (when: string, email: string | null) => (email ? `Inscrit ${when} · ${email}` : `Inscrit ${when}`),
  source: (label: string) => `Source : ${label}`,
  legacyPublic: 'Fichier encore public (envoyé avant le passage en privé).',
  declared: 'Déclaré',
  facts: {
    company: 'Société',
    companyNumber: "N° d'entreprise",
    vat: 'TVA',
    phone: 'Téléphone',
    address: 'Adresse',
  },
  checksTitle: 'Contrôles',
  checksHint: 'Aide-mémoire, rien n’est enregistré.',
  checks: ['Le nom correspond au document', 'Le numéro correspond au document', 'Document de moins de 3 mois'],
  documentTitle: 'Justificatif',
  documentAlt: (company: string) => `Justificatif de ${company}`,
  documentDeposited: (date: string) => `Déposé le ${date}`,
  noDocument: 'Aucun justificatif enregistré pour ce compte.',
  openPdf: 'Ouvrir le PDF',
  openImage: 'Ouvrir en grand',
  registry: 'Vérifier sur le registre',
  registryNone: 'Pas de registre connu pour ce pays.',
  reasonLabel: 'Motif de refus',
  reasonPlaceholder: 'Motif de refus (si refus)',
  reasons: [
    'Le justificatif ne correspond pas au numéro',
    'Document illisible ou expiré',
    'Activité hors optique',
    'Autre',
  ],
  detailLabel: 'Précisions',
  detailHint: "facultatif, incluses dans l'e-mail",
  reject: 'Refuser',
  validate: 'Valider le dossier',
  working: 'En cours...',
  reasonRequired: 'Choisissez un motif de refus.',
  otherRequired: 'Précisez le motif « Autre ».',
  confirmValidate: (company: string) =>
    `Valider le dossier de ${company} ? Un e-mail part avec le lien vers les formules.`,
  confirmReject: (company: string, reason: string) =>
    `Refuser le dossier de ${company} ?\n\nMotif envoyé par e-mail : ${reason}`,
  done: {
    validated: 'Dossier validé. E-mail envoyé avec le lien vers les formules.',
    rejected: 'Dossier refusé. E-mail envoyé avec le motif.',
  },
  fullProfile: 'Fiche complète',
}

/** Registres publics par pays (liens de recherche, numéro inclus quand le site le permet). */
export function registryUrl(country: string | null | undefined, companyNumber: string | null | undefined): string | null {
  const raw = (companyNumber ?? '').trim()
  const digits = raw.replace(/\D/g, '')
  switch ((country ?? '').toUpperCase()) {
    case 'BE': {
      if (!digits) return 'https://kbopub.economie.fgov.be/kbopub/zoeknummerform.html'
      const number = digits.length === 9 ? `0${digits}` : digits
      return `https://kbopub.economie.fgov.be/kbopub/toonondernemingps.html?ondernemingsnummer=${number}`
    }
    case 'FR':
      return digits
        ? `https://annuaire-entreprises.data.gouv.fr/rechercher?terme=${digits}`
        : 'https://annuaire-entreprises.data.gouv.fr/'
    case 'NL':
      return digits ? `https://www.kvk.nl/zoeken/?q=${digits}` : 'https://www.kvk.nl/zoeken/'
    case 'LU':
      // Le registre luxembourgeois ne prend pas de numéro dans l'adresse.
      return 'https://www.lbr.lu/'
    default:
      return null
  }
}

/** Statuts de compte (libellés existants de l'admin). */
export const userStatusLabels: Record<string, string> = {
  validated: 'Validé',
  pending: 'En attente',
  incomplete: 'Incomplet',
  rejected: 'Rejeté',
  suspended: 'Suspendu',
  awaiting_payment: 'En attente de paiement',
  archived: 'Archivé',
}

export const usersCopy = {
  metaTitle: 'Utilisateurs · Administration',
  title: 'Utilisateurs',
  count: (n: number) => `${n} ${plural(n, 'utilisateur')}`,
  searchPlaceholder: 'Nom, entreprise',
  filters: {
    all: 'Tous',
    validated: 'Validés',
    pending: 'En attente',
    rejected: 'Rejetés',
    suspended: 'Suspendus',
  },
  active: 'Actif',
  validatedUnpaid: 'Validé, en attente de paiement',
  admin: 'Admin',
  registeredOn: (date: string) => `inscrit le ${date}`,
  pendingInfo: 'dossier en cours',
  empty: 'Aucun utilisateur',
  emptyFiltered: 'Essayez de modifier vos critères de recherche.',
  emptyAll: 'Les nouveaux utilisateurs apparaîtront ici.',
  examine: 'Examiner',
  actions: {
    validate: 'Valider',
    reject: 'Rejeter',
    suspend: 'Suspendre',
    reactivate: 'Réactiver',
    archive: 'Archiver',
    remove: 'Supprimer',
    removeForever: 'Supprimer définitivement',
  },
  prompts: {
    validate: 'Valider cet utilisateur ?',
    reject:
      'Rejeter cet utilisateur ? Cette action est définitive.\n\n' +
      "Motif (optionnel) : il sera inclus dans l'email envoyé à l'utilisateur :",
    suspend:
      'Suspendre cet utilisateur ? Il ne pourra plus se connecter.\n\n' +
      "Motif (optionnel) : il sera inclus dans l'email envoyé à l'utilisateur :",
    reactivate: 'Réactiver cet utilisateur ?',
    archiveReason: "Raison de l'archivage (optionnel) :",
    archive: 'Archiver cet utilisateur ? Il sera conservé pendant 5 ans pour conformité légale (RGPD).',
    removeArchived:
      "ATTENTION : supprimer définitivement cet utilisateur archivé ? Cette action est IRRÉVERSIBLE et ne peut être effectuée que si la période d'archivage est expirée.",
    forceRemove: 'Supprimer définitivement cet utilisateur et son compte auth ? Cette action est IRRÉVERSIBLE.',
    removed: 'Utilisateur supprimé définitivement',
  },
  detail: {
    subtitle: 'Gestion utilisateur',
    personal: 'Informations personnelles',
    firstName: 'Prénom',
    lastName: 'Nom',
    email: 'E-mail',
    phone: 'Téléphone',
    company: 'Entreprise',
    companyName: "Nom de l'entreprise",
    companyNumber: "N° d'entreprise",
    vat: 'N° TVA',
    address: 'Adresse',
    city: 'Ville',
    country: 'Pays',
    document: 'Document officiel',
    openPdf: 'Ouvrir le document PDF',
    documentAlt: 'Document officiel',
    deposited: (date: string) => `Déposé le ${date}`,
    source: 'Source',
    validation: 'Actions de validation',
    validationHint: 'La validation se fait aussi depuis Dossiers, avec les contrôles.',
    info: 'Informations',
    registered: 'Inscription',
    plan: 'Formule souscrite',
    launchUsed: 'Offre de lancement utilisée le',
    feeWaived: `${EARLY_BIRD_FEE_EUROS} euros offerts`,
    trialEnd: "Fin d'essai",
    adminRole: 'Administrateur',
    actions: 'Actions',
    unpaidHint:
      "Compte validé, aucun abonnement en règle : l'utilisateur n'a pas encore accès à la plateforme.",
  },
}

/** Statuts d'annonce absents de lib/copy/listing-statuses (modération). */
export const adminListingStatusLabels: Record<string, string> = {
  suspended: 'Suspendue',
  banned: 'Bannie',
  archived: 'Archivée',
}

export const listingsCopy = {
  metaTitle: 'Annonces · Administration',
  title: 'Annonces',
  count: (n: number) => `${n} ${plural(n, 'annonce')}`,
  searchPlaceholder: 'Marque, modèle, vendeur',
  filters: { all: 'Toutes', unit: 'Unitaires', lot: 'Lots' },
  unit: 'Unitaire',
  lot: 'Lot',
  item: 'Produit',
  lotTitle: 'Lot de lunettes',
  seller: 'Vendeur',
  empty: 'Aucune annonce',
  emptyFiltered: 'Essayez de modifier vos critères de recherche.',
  emptyAll: 'Aucune annonce sur la plateforme.',
  views: (n: number) => `${n} ${plural(n, 'vue')}`,
  actions: {
    view: 'Voir',
    publicView: 'Vue publique',
    suspend: 'Suspendre',
    reactivate: 'Réactiver',
    ban: 'Bannir',
    remove: 'Supprimer',
  },
  prompts: {
    suspend: 'Suspendre cette annonce temporairement ?',
    reactivate: 'Réactiver cette annonce ?',
    banReason: 'Raison du bannissement (sera envoyée au vendeur par email) :',
    banReasonRequired: 'Vous devez fournir une raison',
    banConfirm: (reason: string) => `Confirmer le bannissement pour la raison : "${reason}" ?`,
    banned: 'Annonce bannie.',
    remove: 'SUPPRIMER définitivement cette annonce de la base de données ?',
  },
  detail: {
    subtitle: 'Gestion admin',
    adminActions: 'Actions administrateur',
    details: "Détails de l'annonce",
    brandModel: 'Marque et modèle',
    reference: 'Référence',
    price: 'Prix',
    state: 'État',
    description: 'Description',
    totalPrice: 'Prix total',
    stats: 'Statistiques',
    views: 'Vues',
    online: 'En ligne',
    days: (n: number) => `${n} j`,
    seller: 'Vendeur',
    company: 'Entreprise',
    contact: 'Contact',
    city: 'Ville',
    profile: 'Voir le profil',
    photoAlt: "Photo de l'annonce",
  },
}

export const messageStatusLabels: Record<string, string> = {
  new: 'Nouveau',
  read: 'Lu',
  replied: 'Répondu',
  archived: 'Archivé',
}

export const messagesCopy = {
  metaTitle: 'Messages de contact · Administration',
  title: 'Messages de contact',
  count: (n: number) => `${n} ${plural(n, 'message')}`,
  searchPlaceholder: 'Nom, e-mail, sujet',
  filters: { all: 'Tous', new: 'Nouveaux', read: 'Lus', replied: 'Répondus', archived: 'Archivés' },
  empty: 'Aucun message',
  emptyFiltered: 'Essayez de modifier vos critères de recherche.',
  emptyAll: 'Les nouveaux messages apparaîtront ici.',
  read: 'Lire le message',
  actions: {
    reply: 'Répondre',
    email: 'E-mail',
    markReplied: 'Marquer répondu',
    markUnreplied: 'Marquer non répondu',
    archive: 'Archiver',
    unarchive: 'Désarchiver',
  },
  /** Erreurs des actions admin : toujours affichées, jamais d'échec silencieux. */
  errors: {
    failed: "L'action n'a pas pu être enregistrée. Réessayez dans un instant.",
    notChanged: "Ce message n'a pas été modifié : il a peut-être déjà changé ou été supprimé. Rechargez la page.",
    invalidStatus: 'Statut inconnu.',
    replyStatus: 'Réponse envoyée, mais le message n’a pas pu être marqué « répondu ».',
  },
  archiveConfirm: 'Archiver ce message ? Il sera conservé pendant 5 ans pour conformité légale.',
  dialog: {
    title: 'Répondre par messagerie interne',
    to: (name: string, email: string, subject: string) => `Réponse à ${name} (${email}) concernant : ${subject}`,
    label: 'Votre réponse',
    placeholder: 'Écrivez votre réponse... (Entrée pour envoyer)',
    hint: 'Entrée pour envoyer, Maj+Entrée pour une nouvelle ligne.',
    cancel: 'Annuler',
    send: 'Envoyer',
    sending: 'Envoi...',
    close: 'Fermer',
    empty: 'Veuillez écrire un message',
    error: 'Une erreur est survenue',
    subject: (subject: string) => `Re: ${subject}`,
  },
}

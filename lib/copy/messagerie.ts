/**
 * Textes de la messagerie (bloc 10) : liste des conversations, fil,
 * panneau de droite et signalement.
 *
 * Importé par des composants client et par l'action serveur de signalement.
 */

const plural = (n: number, word: string, many = `${word}s`) => (n > 1 ? many : word)

/** Préfixe du sujet des conversations nées d'une recherche (start-wanted). */
export const WANTED_SUBJECT_PREFIX = 'Recherche: '

/** Titre de la recherche concernée, tiré du sujet de la conversation. */
export function wantedTitleFromSubject(subject: string | null | undefined): string | null {
  if (!subject || !subject.startsWith(WANTED_SUBJECT_PREFIX)) return null
  return subject.slice(WANTED_SUBJECT_PREFIX.length).trim() || null
}

export type ConversationFilter = 'all' | 'unread' | 'sales' | 'purchases'

export const messagerieCopy = {
  metaTitle: 'Messagerie | Opti-Troc',
  list: {
    title: 'Conversations',
    searchLabel: 'Chercher une conversation',
    searchPlaceholder: 'Chercher un confrère ou une annonce',
    filtersLabel: 'Filtrer les conversations',
    filters: {
      all: 'Toutes',
      unread: (n: number) => (n > 0 ? `Non lues · ${n}` : 'Non lues'),
      sales: 'Mes ventes',
      purchases: 'Mes achats',
    } satisfies Record<ConversationFilter, string | ((n: number) => string)>,
    unreadDot: 'Non lu',
    you: 'Vous : ',
    wantedAbout: (title: string) => `Recherche : ${title}`,
    unknownMember: 'Membre',
    newConversation: 'Nouvelle conversation',
    empty: {
      title: 'Aucune conversation',
      text: 'Quand vous contactez un confrère depuis une annonce ou une recherche, la conversation apparaît ici.',
      cta: { href: '/shop', label: 'Parcourir les annonces' },
    },
    noResult: 'Aucune conversation ne correspond.',
    loading: 'Chargement des conversations',
  },
  thread: {
    back: 'Retour aux conversations',
    verified: (place: string | null) => (place ? `Vérifié · ${place}` : 'Vérifié'),
    more: "Plus d'options",
    today: "Aujourd'hui",
    yesterday: 'Hier',
    loading: 'Chargement des messages',
    empty: 'Aucun message pour le moment.',
    listingLink: (title: string) => `Voir l'annonce ${title}`,
    removedListing: 'Annonce retirée',
    wantedEyebrow: 'Recherche',
    inputLabel: 'Votre message',
    placeholder: 'Écrire un message',
    send: 'Envoyer',
    sending: 'Envoi...',
    sendError: "Le message n'a pas pu être envoyé. Réessayez.",
    quickLabel: 'Réponses rapides',
    /** Visibles seulement pour le vendeur de l'annonce ; un clic insère le texte. */
    quickReplies: ['Toujours disponible', 'Je vous la réserve', 'Envoi possible sous 48 h'],
    statusNotice: {
      reserved: 'Annonce réservée',
      sold: 'Annonce vendue',
    } as Record<string, string>,
    noSelection: {
      title: 'Vos messages',
      text: 'Choisissez une conversation pour la lire.',
    },
  },
  menu: {
    details: 'Interlocuteur et annonce',
    help: { href: '/contact', label: 'Aide' },
    report: 'Signaler la conversation',
    remove: 'Supprimer la conversation',
    confirmRemove: 'Supprimer cette conversation ? Elle sera retirée de votre liste.',
    removeError: "La conversation n'a pas pu être supprimée. Réessayez.",
  },
  aside: {
    label: 'Détails de la conversation',
    who: 'Interlocuteur',
    verified: 'Entreprise vérifiée',
    listing: 'Cette annonce',
    wanted: 'Cette recherche',
    report: 'Signaler cette conversation',
  },
  report: {
    title: 'Signaler la conversation',
    intro: "Votre signalement est envoyé à l'équipe Opti-Troc. L'autre membre n'en est pas informé.",
    reasonLegend: 'Motif',
    reasons: {
      scam: 'Arnaque ou tentative d’arnaque',
      behavior: 'Comportement inapproprié',
      misleading: 'Annonce trompeuse',
      other: 'Autre',
    },
    commentLabel: 'Commentaire',
    optional: 'facultatif',
    commentMax: 500,
    counter: (n: number, max: number) => `${n} / ${max}`,
    submit: 'Envoyer',
    sending: 'Envoi...',
    cancel: 'Annuler',
    close: 'Fermer',
    done: 'Merci, nous examinons votre signalement sous 48 h.',
    errors: {
      reason: 'Choisissez un motif.',
      generic: "Le signalement n'a pas pu être envoyé. Réessayez.",
      notParticipant: 'Conversation introuvable.',
      tooMany: (minutes: number) =>
        `Vous avez envoyé plusieurs signalements récemment. Réessayez dans ${minutes} ${plural(minutes, 'minute')}.`,
      auth: 'Votre session a expiré. Reconnectez-vous.',
    },
  },
} as const

export type ReportReason = keyof typeof messagerieCopy.report.reasons
export const REPORT_REASONS = Object.keys(messagerieCopy.report.reasons) as ReportReason[]

/**
 * Textes des recherches de confrères : page publique (/want-to-buy), Mes
 * recherches (/dashboard/wanted-items) et e-mail d'alerte.
 * On n'affiche jamais le nom du demandeur : seulement sa ville et son pays.
 */
import { formatDate } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

export const wantedMeta = {
  title: 'Recherches de confrères',
  description:
    'Les montures et produits recherchés par des opticiens vérifiés. Vous l’avez en stock ? Répondez au confrère depuis la messagerie.',
} as const

/** "il y a 2 h", "hier", "il y a 3 j", sinon la date. */
export function relativeDay(value: string | null, locale?: AppLocale, now = Date.now()): string {
  if (!value) return ''
  const diff = now - new Date(value).getTime()
  const hours = Math.floor(diff / 3_600_000)
  if (hours < 1) return 'à l’instant'
  if (hours < 24) return `il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'hier'
  if (days < 30) return `il y a ${days} j`
  return formatDate(value, { day: 'numeric', month: 'short' }, locale)
}

/** "52 □ 18 · 140", "calibre 52", ou null. */
export function wantedCalibre(lens?: number | null, bridge?: number | null, temple?: number | null): string | null {
  if (!lens && !bridge && !temple) return null
  if (lens && bridge) return temple ? `${lens} □ ${bridge} · ${temple}` : `${lens} □ ${bridge}`
  if (lens) return temple ? `calibre ${lens} · ${temple}` : `calibre ${lens}`
  return [bridge ? `pont ${bridge}` : null, temple ? `branche ${temple}` : null].filter(Boolean).join(' · ')
}

export const wantedPublicCopy = {
  eyebrow: 'Recherches de confrères',
  title: 'Montures et produits recherchés par des opticiens.',
  lead:
    'Si l’un de ces modèles dort dans votre stock, répondez : le confrère est prévenu par e-mail et la conversation s’ouvre dans la messagerie.',
  publishTitle: 'Un client attend un modèle introuvable ?',
  publishText: 'Publiez votre recherche, ça prend 30 secondes.',
  publish: { href: '/dashboard/wanted-items', label: 'Publier une recherche' },
  ref: 'Réf.',
  budget: 'Budget max.',
  noBudget: 'À discuter',
  reply: 'J’ai ce modèle',
  own: 'Votre recherche',
  locked: 'Compte validé requis',
  login: { href: '/login', label: 'Connectez-vous pour répondre' },
  /** Nom neutre montré dans la fenêtre de réponse : jamais le nom du demandeur. */
  buyerLabel: (place: string) => (place ? `un confrère (${place})` : 'un confrère'),
  more: 'Afficher plus de recherches',
  launch: {
    title: 'Les premières recherches arrivent.',
    text:
      'Un client attend une monture introuvable ? Publiez votre recherche avec le calibre et votre budget : les confrères qui l’ont en stock vous écrivent, et vous êtes prévenu par e-mail dès qu’une annonce correspond.',
    publish: { href: '/dashboard/wanted-items', label: 'Publier une recherche' },
    shop: { href: '/shop', label: 'Voir les annonces' },
  },
} as const

export const wantedDashboardCopy = {
  title: 'Mes recherches',
  lead: 'Visibles par tous les confrères. Vous êtes prévenu par e-mail dès qu’une annonce correspond.',
  newAnchor: { href: '#nouvelle', label: 'Nouvelle recherche' },
  budget: 'budget',
  noBudget: 'sans budget',
  status: { active: 'Active', fulfilled: 'Trouvée', cancelled: 'Suspendue' } as Record<string, string>,
  matches: (count: number) => (count === 0 ? 'Aucune' : `${count} ${count > 1 ? 'annonces' : 'annonce'}`),
  matchBadge: 'Correspond',
  /** Correspondance pas encore vue à l'ouverture de Mes recherches. */
  newMatch: 'Nouveau',
  noMatch:
    'Aucune annonce pour l’instant. Vous recevrez un e-mail dès qu’un confrère publie ce modèle ou vous écrit.',
  empty: 'Vous n’avez pas encore de recherche. Créez la première avec le formulaire.',
  actions: {
    edit: 'Modifier',
    suspend: 'Suspendre',
    resume: 'Réactiver',
    delete: 'Supprimer',
  },
  editTitle: 'Modifier la recherche',
  editDescription: 'Modifiez les critères de votre recherche.',
  deleteTitle: 'Supprimer la recherche',
  deleteDescription: 'Êtes-vous sûr de vouloir supprimer cette recherche ? Cette action est irréversible.',
  cancel: 'Annuler',
  save: 'Enregistrer',
  saving: 'Enregistrement...',
  deleting: 'Suppression...',
  form: {
    eyebrow: 'Nouvelle recherche',
    title: 'Quel modèle vous manque ?',
    brand: 'Marque',
    brandPlaceholder: 'Ex. Lindberg',
    model: 'Modèle',
    modelPlaceholder: 'Ex. Air Titanium Rim 9704',
    reference: 'Référence',
    referencePlaceholder: 'Ex. RB2140, OO9102',
    optional: 'facultatif',
    calibre: 'Calibre en mm',
    calibreHint: 'Verre et pont comparés à 1 mm près. Branche indicative.',
    lens: 'Verre',
    bridge: 'Pont',
    temple: 'Branche',
    lensPlaceholder: '52',
    bridgePlaceholder: '18',
    templePlaceholder: '140',
    budget: 'Budget maximum',
    budgetPlaceholder: '220',
    details: 'Précisions',
    detailsPlaceholder: 'Coloris, état minimum, quantité...',
    submit: 'Publier la recherche',
    submitting: 'Publication...',
    notLogged: 'Vous devez être connecté',
    sizeRange: (label: string, min: number, max: number) => `${label} : entre ${min} et ${max} mm.`,
  },
} as const

/** Bornes acceptées pour le calibre d'une recherche (mêmes que la base). */
export const WANTED_SIZE_RANGES = {
  size_lens: { min: 30, max: 70 },
  size_bridge: { min: 10, max: 30 },
  size_temple: { min: 110, max: 160 },
} as const

export const wantedAlertCopy = {
  subject: 'Une annonce correspond à votre recherche',
  title: 'Une annonce correspond à votre recherche',
  intro: 'Un confrère vient de publier une monture qui correspond à l’une de vos recherches sur Opti-Troc.',
  /** Produit (bloc 13). */
  introItem: 'Un confrère vient de publier un produit qui correspond à l’une de vos recherches sur Opti-Troc.',
  categoryType: 'Catégorie · type',
  itemTitle: 'Annonce',
  brand: 'Marque',
  model: 'Modèle',
  calibre: 'Calibre',
  price: 'Prix',
  viewListing: 'Voir l’annonce',
  mySearches: 'Gérer mes recherches',
  footer: 'Vous recevez cet e-mail parce que vous avez une recherche active sur Opti-Troc.',
} as const

/**
 * Textes de l'en-tête et du pied de page (français).
 * Source unique : Header.tsx et Footer.tsx ne contiennent aucun texte en dur.
 */

export interface CopyLink {
  href: string
  label: string
}

/**
 * Comptes officiels d'Opti-Troc sur les réseaux sociaux : source unique
 * (pied de page, données structurées sameAs). Ordre d'affichage : LinkedIn,
 * Instagram, Facebook. Une URL vide masque le lien.
 */
export const SOCIAL_URLS: Record<'linkedin' | 'instagram' | 'facebook', string> = {
  linkedin: 'https://www.linkedin.com/company/opti-troc-com',
  instagram: 'https://www.instagram.com/opti_troc/',
  facebook: 'https://www.facebook.com/profile.php?id=61597302655078',
}

export const CONTACT_EMAIL = 'contact@opti-troc.com'

export const brandCopy = {
  name: 'Opti-Troc',
  homeLabel: "Opti-Troc, retour à l'accueil",
} as const

export const headerCopy = {
  navLabel: 'Navigation principale',
  /** Liens visiteur. Tarifs est filtré tant que sa route n'existe pas. */
  publicLinks: [
    { href: '/shop', label: 'Annonces' },
    { href: '/want-to-buy', label: 'Recherches' },
    { href: '/tarifs', label: 'Tarifs' },
    { href: '/about', label: 'À propos' },
    { href: '/contact', label: 'Contact' },
  ],
  /** Liens membre connecté : les mêmes que le visiteur (l'espace est sous le rond aux initiales). */
  memberLinks: [
    { href: '/shop', label: 'Annonces' },
    { href: '/want-to-buy', label: 'Recherches' },
    { href: '/tarifs', label: 'Tarifs' },
    { href: '/about', label: 'À propos' },
    { href: '/contact', label: 'Contact' },
  ],
  search: { href: '/shop', label: 'Rechercher' },
  login: { href: '/login', label: 'Connexion' },
  register: { href: '/register', label: 'Créer un compte' },
  publish: { href: '/dashboard/listings/new', label: 'Publier' },
  messages: { href: '/dashboard/messages', label: 'Messagerie' },
  /** Libellé accessible de la messagerie avec le nombre de non lus. */
  messagesWithUnread: (count: number) =>
    count > 0
      ? `Messagerie, ${count} ${count > 1 ? 'non lus' : 'non lu'}`
      : 'Messagerie',
  accountMenu: (name: string) => `Menu du compte, ${name}`,
  openMenu: 'Ouvrir le menu',
  panelTitle: 'Menu',
  home: { href: '/', label: 'Accueil' },
  /** Menu du rond aux initiales, dans cet ordre. */
  account: {
    dashboard: { href: '/dashboard', label: 'Mon espace' },
    listings: { href: '/dashboard/listings', label: 'Mes annonces' },
    messages: { href: '/dashboard/messages', label: 'Messagerie' },
    wanted: { href: '/dashboard/wanted-items', label: 'Mes recherches' },
    profile: { href: '/dashboard/profil', label: 'Profil et abonnement' },
    logout: 'Se déconnecter',
  },
} as const

export const footerCopy = {
  tagline:
    "Marketplace B2B pour professionnels de l'optique. Achetez et vendez votre stock entre opticiens vérifiés.",
  socialLabel: 'Réseaux sociaux',
  social: {
    linkedin: 'LinkedIn',
    instagram: 'Instagram',
    facebook: 'Facebook',
  },
  /** Nom accessible d'un lien de réseau social. */
  socialAria: (network: string) => `Opti-Troc sur ${network}`,
  columns: [
    {
      title: 'Navigation',
      links: [
        { href: '/', label: 'Accueil' },
        { href: '/shop', label: 'Annonces' },
        { href: '/want-to-buy', label: 'Recherches' },
        { href: '/tarifs', label: 'Tarifs' },
        { href: '/about', label: 'À propos' },
        { href: '/contact', label: 'Contact' },
      ],
    },
    {
      title: 'Mon compte',
      links: [
        { href: '/login', label: 'Connexion' },
        { href: '/register', label: 'Créer un compte' },
        { href: '/dashboard', label: 'Tableau de bord' },
        { href: '/dashboard/listings', label: 'Mes annonces' },
        { href: '/dashboard/wanted-items', label: 'Mes recherches' },
      ],
    },
    {
      title: 'Informations légales',
      links: [
        { href: '/legal/terms', label: "Conditions d'utilisation" },
        { href: '/legal/privacy', label: 'Politique de confidentialité' },
        { href: '/legal/cookies', label: 'Politique des cookies' },
        { href: '/legal/mentions', label: 'Mentions légales' },
        { href: '/legal/cgv', label: 'CGV' },
      ],
    },
  ],
  copyright: '© 2026 Opti-Troc, édité par Tanuki Corporation. Tous droits réservés.',
  email: CONTACT_EMAIL,
  cookies: 'Modifier mes préférences cookies',
} as const

/**
 * Routes annoncées dans les textes mais pas encore créées : leurs liens sont
 * masqués. Ajouter ici une route future, la retirer une fois la page créée.
 */
export const PENDING_ROUTES: readonly string[] = []

export function isLinkAvailable(link: CopyLink): boolean {
  return !PENDING_ROUTES.includes(link.href)
}

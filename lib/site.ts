/**
 * Constantes du site qui ne se traduisent pas (adresses, comptes, routes).
 * Les textes, eux, sont dans messages/<langue>.json.
 */

/** Lien de navigation (texte traduit, adresse fixe). */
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

/** Téléphone affiché (page Contact, mentions légales) et lien d'appel. */
export const CONTACT_PHONE = { value: '+32 465 18 68 66', href: 'tel:+32465186866' } as const

/**
 * Routes annoncées dans les textes mais pas encore créées : leurs liens sont
 * masqués. Ajouter ici une route future, la retirer une fois la page créée.
 */
export const PENDING_ROUTES: readonly string[] = []

export function isLinkAvailable(link: { href: string }): boolean {
  return !PENDING_ROUTES.includes(link.href)
}

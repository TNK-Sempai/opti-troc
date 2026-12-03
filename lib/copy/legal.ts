/**
 * Textes d'interface des pages légales (bloc 11) : menu des documents,
 * titres et encadrés « En résumé ».
 *
 * Les résumés viennent des textes légaux v2 (version du 3 décembre 2026).
 * Les textes juridiques eux-mêmes restent dans chaque page
 * (app/(marketplace)/legal/*) et dans lib/legal/cgv-abonnement.ts, mot pour mot.
 */

export type LegalDocKey = 'cgv' | 'terms' | 'mentions' | 'privacy' | 'cookies'

export interface LegalDocCopy {
  href: string
  /** Libellé du menu. */
  label: string
  /** Titre de la page. */
  title: string
  summary: string
}

export const legalDocs: Record<LegalDocKey, LegalDocCopy> = {
  cgv: {
    href: '/legal/cgv',
    label: 'Conditions générales de vente',
    title: 'Conditions générales de vente',
    summary: "l'abonnement, son prix, sa durée, sa résiliation et le traitement des comptes frauduleux.",
  },
  terms: {
    href: '/legal/terms',
    label: "Conditions d'utilisation",
    title: "Conditions générales d'utilisation",
    summary: "qui peut s'inscrire, ce qu'on peut publier et comment se passent les échanges entre membres.",
  },
  mentions: {
    href: '/legal/mentions',
    label: 'Mentions légales',
    title: 'Mentions légales',
    summary: 'qui édite Opti-Troc, comment le joindre et où le site est hébergé.',
  },
  privacy: {
    href: '/legal/privacy',
    label: 'Confidentialité',
    title: 'Politique de confidentialité',
    summary: 'quelles données Opti-Troc traite, pourquoi, avec quels prestataires, combien de temps, et comment exercer vos droits.',
  },
  cookies: {
    href: '/legal/cookies',
    label: 'Cookies',
    title: 'Politique des cookies',
    summary: "les cookies nécessaires sont toujours actifs ; la mesure d'audience et la publicité ne s'activent qu'avec votre accord, que vous pouvez retirer à tout moment.",
  },
}

/** Version publiée des textes légaux : à changer à chaque nouvelle version. */
export const LEGAL_TEXTS_VERSION = '3 décembre 2026'

export const LEGAL_DOC_ORDER: LegalDocKey[] = ['cgv', 'terms', 'mentions', 'privacy', 'cookies']

export const legalCopy = {
  navLabel: 'Documents légaux',
  eyebrow: 'Informations légales',
  summaryLead: 'En résumé : ',
  /** Date fixe de la version publiée des textes, affichée en tête de chaque page. */
  version: (date: string) => `Version du ${date}`,
  metaTitle: (title: string) => `${title}`,
} as const

/** Numéro de section : 01, 02... */
export const sectionNumber = (index: number) => String(index + 1).padStart(2, '0')

/** Titre existant sans sa numérotation d'origine ("1. Objet" devient "Objet"). */
export const stripNumbering = (title: string) => title.replace(/^\d+\.\s*/, '')

/** Ancre d'une section, à partir de son titre. */
export function sectionAnchor(title: string): string {
  return stripNumbering(title)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

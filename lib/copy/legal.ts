/**
 * Textes d'interface des pages légales (bloc 11) : menu des documents,
 * titres et encadrés « En résumé ».
 *
 * Les résumés sont des textes d'aide repris de la maquette, pas des textes
 * juridiques. Les textes juridiques eux-mêmes restent dans chaque page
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
    summary: "l'abonnement, sa durée, sa résiliation et le traitement des comptes frauduleux.",
  },
  terms: {
    href: '/legal/terms',
    label: "Conditions d'utilisation",
    title: "Conditions générales d'utilisation",
    summary: 'ce que vous pouvez publier et comment se passent les échanges entre membres.',
  },
  mentions: {
    href: '/legal/mentions',
    label: 'Mentions légales',
    title: 'Mentions légales',
    summary: 'qui édite Opti-Troc et où le site est hébergé.',
  },
  privacy: {
    href: '/legal/privacy',
    label: 'Confidentialité',
    title: 'Politique de confidentialité',
    summary: 'quelles données nous gardons, pourquoi, et comment les supprimer.',
  },
  cookies: {
    href: '/legal/cookies',
    label: 'Cookies',
    title: 'Politique des cookies',
    summary: 'les cookies utilisés et comment les refuser.',
  },
}

export const LEGAL_DOC_ORDER: LegalDocKey[] = ['cgv', 'terms', 'mentions', 'privacy', 'cookies']

export const legalCopy = {
  navLabel: 'Documents légaux',
  eyebrow: 'Informations légales',
  summaryLead: 'En résumé : ',
  /** Affichée seulement si le texte porte une date réelle. */
  updated: (date: string) => `Dernière mise à jour : ${date}`,
  metaTitle: (title: string) => `${title} | Opti-Troc`,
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

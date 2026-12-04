/**
 * Référencement : les textes sont dans messages/<langue>.json (espace de
 * noms « seo », seoCopy), lus par lib/seo.ts, lib/seo-request.ts, le layout
 * racine et components/seo/JsonLd.tsx.
 *
 * Reste ici, jusqu'à la session 3 de l'extraction (pages légales) : les
 * descriptions des pages légales (seoCopy.legal). scripts/i18n-export-copy.mjs
 * les recopie dans messages/fr.json.
 */
import type { LegalDocKey } from '@/lib/copy/legal'

export const seoCopy = {
  legal: {
    cgv: 'Conditions générales de vente d’Opti-Troc : abonnement, essai, résiliation et rôle de la plateforme entre professionnels de l’optique.',
    terms: 'Conditions générales d’utilisation d’Opti-Troc, marketplace réservée aux professionnels de l’optique.',
    mentions: 'Mentions légales d’Opti-Troc : éditeur, contact et hébergement du site.',
    privacy: 'Politique de confidentialité d’Opti-Troc : données collectées, utilisation et droits des membres.',
    cookies: 'Politique des cookies d’Opti-Troc : cookies utilisés et gestion de vos préférences.',
  } satisfies Record<LegalDocKey, string>,
} as const

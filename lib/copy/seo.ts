/**
 * Textes du référencement (bloc 14) : nom du site, descriptions par défaut,
 * pages légales, catégories de /shop, données structurées, fils d'Ariane.
 *
 * Les titres et descriptions des autres pages restent dans leur fichier
 * (homeMeta, shopMeta, wantedMeta, tarifsMeta, aboutMeta, contactMeta).
 */
import type { LegalDocKey } from '@/lib/copy/legal'
import type { ItemCategoryKey } from '@/lib/product-categories'

export const seoCopy = {
  siteName: 'Opti-Troc',
  /** Modèle de titre : « %s · Opti-Troc ». */
  titleTemplate: '%s · Opti-Troc',
  titleSuffix: ' · Opti-Troc',
  defaultTitle: 'Opti-Troc : marketplace de déstockage pour opticiens',
  defaultDescription:
    'Marketplace B2B entre opticiens vérifiés de France et du Benelux : montures, lots, accessoires et matériel en déstockage, sans commission.',

  /** /shop filtrée par catégorie : titre et description propres. */
  shopCategories: {
    unit: {
      title: 'Montures en déstockage pour opticiens',
      description: 'Montures de vue, solaires et sport vendues à l’unité entre opticiens vérifiés. Calibre, état et ville sur chaque annonce.',
    },
    lot: {
      title: 'Lots de montures en déstockage pour opticiens',
      description: 'Lots de montures et fins de série vendus entre opticiens vérifiés de France et du Benelux, sans commission.',
    },
    accessoire: {
      title: 'Accessoires d’optique en déstockage',
      description: 'Étuis, cordons, présentoirs et chiffons vendus entre opticiens vérifiés, sans commission.',
    },
    entretien: {
      title: 'Produits d’entretien pour opticiens en déstockage',
      description: 'Sprays, lingettes et microfibres non entamés, avec leur date de péremption, vendus entre opticiens vérifiés.',
    },
    piece: {
      title: 'Pièces détachées de lunettes en déstockage',
      description: 'Plaquettes, charnières, vis et branches vendues entre opticiens vérifiés, avec l’état et la compatibilité.',
    },
    materiel: {
      title: 'Matériel d’optique d’occasion pour opticiens',
      description: 'Frontofocomètres, meuleuses, autoréfractomètres, lampes à fente et mobilier vendus entre opticiens vérifiés.',
    },
  } satisfies Record<'unit' | 'lot' | ItemCategoryKey, { title: string; description: string }>,

  legal: {
    cgv: 'Conditions générales de vente d’Opti-Troc : abonnement, essai, résiliation et rôle de la plateforme entre professionnels de l’optique.',
    terms: 'Conditions générales d’utilisation d’Opti-Troc, marketplace réservée aux professionnels de l’optique.',
    mentions: 'Mentions légales d’Opti-Troc : éditeur, contact et hébergement du site.',
    privacy: 'Politique de confidentialité d’Opti-Troc : données collectées, utilisation et droits des membres.',
    cookies: 'Politique des cookies d’Opti-Troc : cookies utilisés et gestion de vos préférences.',
  } satisfies Record<LegalDocKey, string>,

  /** Fiche : description sans prix. */
  listingDescription: (parts: (string | null | undefined)[]) =>
    parts.filter(Boolean).join(' · ') || 'Annonce entre opticiens vérifiés sur Opti-Troc.',
  listingFallbackPlace: 'Annonce entre opticiens vérifiés',

  organization: {
    name: 'Opti-Troc',
    publisher: 'Tanuki Corporation',
    email: 'contact@opti-troc.com',
    logoPath: '/opti-troc-logo-rond.png',
  },

  breadcrumbs: {
    home: 'Accueil',
    shop: 'Annonces',
  },
} as const

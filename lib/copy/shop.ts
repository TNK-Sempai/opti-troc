/**
 * Textes de la liste des annonces (/shop). Français, accents corrects.
 * Aucun compteur de catalogue n'est affiché.
 */

export const shopMeta = {
  title: 'Montures, accessoires et matériel en déstockage pour opticiens | Opti-Troc',
  description:
    'Montures, lots, accessoires et matériel vendus entre opticiens vérifiés de France et du Benelux. Sans commission.',
} as const

export const shopCopy = {
  breadcrumbLabel: 'Fil d’Ariane',
  home: { href: '/', label: 'Accueil' },
  current: 'Annonces',

  /**
   * Titre selon le filtre : catégorie de monture, type d'annonce ou catégorie
   * de produit (bloc 13, libellé tiré de lib/product-categories.ts).
   */
  title: (category: string | null, type: string | null = null, itemLabel: string | null = null) =>
    itemLabel
      ? itemLabel
      : type === 'lot'
        ? 'Lots de montures'
        : category === 'vue'
          ? 'Montures de vue'
          : category === 'solaires'
            ? 'Montures solaires'
            : category === 'sport'
              ? 'Montures de sport'
              : type === 'unit'
                ? 'Montures'
                : type === 'item'
                  ? 'Produits'
                  : 'Toutes les annonces',
  subtitle: 'Montures, accessoires et matériel en déstockage, vendus par des opticiens vérifiés',

  search: {
    label: 'Rechercher une marque, un modèle, une référence, un calibre ou un produit',
    placeholder: 'Marque, modèle, référence, calibre ou produit',
  },

  /** Pastilles de catégories (bloc 13). */
  categories: {
    label: 'Catégories',
    all: 'Tout',
  },

  sort: {
    label: 'Trier par',
    options: [
      { value: 'recent', label: 'Plus récentes' },
      { value: 'price_asc', label: 'Prix croissant' },
      { value: 'price_desc', label: 'Prix décroissant' },
      { value: 'views', label: 'Plus consultées' },
    ],
  },
  view: { label: 'Affichage', grid: 'Grille', list: 'Liste' },

  filters: {
    title: 'Filtres',
    open: (active: number) => (active > 0 ? `Filtres · ${active}` : 'Filtres'),
    close: 'Fermer les filtres',
    clear: 'Tout effacer',
    showResults: 'Voir les annonces',
    asideLabel: 'Filtres',
    type: 'Type d’annonce',
    typeOptions: [
      { value: '', label: 'Tout' },
      { value: 'unit', label: 'Unité' },
      { value: 'lot', label: 'Lot' },
    ],
    brand: 'Marque',
    brandSearch: 'Chercher une marque',
    brandAll: 'Toutes les marques',
    brandMore: 'Voir toutes les marques',
    brandLess: 'Voir moins de marques',
    brandNone: 'Aucune marque ne correspond.',
    state: 'État',
    stateAll: 'Tous les états',
    gender: 'Genre',
    category: 'Catégorie',
    price: 'Prix',
    priceMin: 'Prix minimum',
    priceMax: 'Prix maximum',
    priceMinPlaceholder: 'Min €',
    priceMaxPlaceholder: 'Max €',
    priceTo: 'à',
    priceApply: 'Appliquer',
  },

  chips: {
    label: 'Filtres actifs',
    remove: (label: string) => `Retirer le filtre ${label}`,
    search: (value: string) => `« ${value} »`,
    price: (min?: string, max?: string) =>
      min && max ? `${min} € à ${max} €` : min ? `Dès ${min} €` : `Jusqu’à ${max} €`,
  },

  promo: {
    title: 'Pas le bon calibre ou le bon coloris ?',
    text: 'Publiez une recherche : les confrères qui l’ont en stock vous écrivent.',
    cta: { href: '/dashboard/wanted-items', label: 'Publier une recherche' },
  },

  more: 'Afficher 12 annonces de plus',

  launch: {
    title: 'Les premières annonces arrivent.',
    text:
      'Opti-Troc ouvre avec ses premiers membres. Vous cherchez une monture ou un produit précis ? Publiez une recherche : les confrères qui l’ont en stock vous écrivent directement.',
    search: { href: '/dashboard/wanted-items', label: 'Publier une recherche' },
    publish: { href: '/dashboard/listings/new', label: 'Publier une annonce' },
    frameLabel: 'Dessin d’une monture pantos dorée',
  },

  empty: {
    title: 'Aucune annonce ne correspond.',
    text: 'Élargissez vos filtres, ou publiez une recherche : les confrères qui l’ont vous écrivent.',
    reset: { href: '/shop', label: 'Effacer les filtres' },
    search: { href: '/dashboard/wanted-items', label: 'Publier une recherche' },
  },

  sold: {
    title: 'Vendues récemment',
    text: 'Les ventes conclues ces dernières 48 heures',
    today: (lot: boolean) => (lot ? 'Vendu aujourd’hui' : 'Vendue aujourd’hui'),
    yesterday: (lot: boolean) => (lot ? 'Vendu hier' : 'Vendue hier'),
  },

  card: {
    priceHidden: 'Prix réservé aux membres',
    photoMissing: 'Photo à venir',
    lotSpec: (pieces: number, refs: number) =>
      `${pieces} ${pieces > 1 ? 'pièces' : 'pièce'} · ${refs} réf.`,
  },
} as const

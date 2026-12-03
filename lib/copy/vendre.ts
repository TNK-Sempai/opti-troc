/**
 * Textes de la création et de la modification d'annonce (bloc 9).
 * Maquette : design-ref/vendre/Vendre.dc.html.
 */

export const STATE_CARDS = [
  { value: 'neuf_etiquette', label: 'Neuf, étiqueté', def: 'Jamais porté, étiquette fournisseur présente', level: 4 },
  { value: 'neuf_sans_etiquette', label: 'Neuf, sans étiquette', def: 'Jamais porté, vitrine ou présentoir', level: 3 },
  { value: 'tres_bon', label: 'Très bon état', def: "Traces d'essayage invisibles à 30 cm", level: 2 },
  { value: 'bon', label: 'Bon état', def: "Micro-rayures, décrites dans l'annonce", level: 1 },
] as const

export const CATEGORY_OPTIONS = [
  { value: 'vue', label: 'Vue' },
  { value: 'solaires', label: 'Solaire' },
  { value: 'sport', label: 'Sport' },
] as const

export const GENDER_OPTIONS = [
  { value: 'homme', label: 'Homme' },
  { value: 'femme', label: 'Femme' },
  { value: 'mixte', label: 'Mixte' },
  { value: 'enfant', label: 'Enfant' },
] as const

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one)

export const vendreCopy = {
  close: 'Fermer',
  closeHref: '/dashboard/listings',
  newTitle: 'Nouvelle annonce',
  editTitle: "Modifier l'annonce",
  editDraftTitle: 'Reprendre le brouillon',
  saveDraft: 'Enregistrer en brouillon',
  saveDraftQuit: 'Enregistrer et quitter',
  savingDraft: 'Enregistrement...',
  draftHint: 'Brouillon : marque, modèle, catégorie, genre, état et prix suffisent.',
  draftLotHint: 'Brouillon : au moins un article complet et le prix total suffisent.',
  typeLabel: "Type d'annonce",
  typeUnit: 'Une monture',
  typeLot: 'Un lot',
  // Bloc 13 : les 6 tuiles « Que vendez-vous ? » remplacent la bascule Monture / Lot.
  unitHeading: 'Que vendez-vous ?',
  lotHeading: 'Que vendez-vous ?',
  editHeading: "Modifier l'annonce",
  required: 'obligatoire',

  model: {
    title: 'Quel modèle ?',
    hint: 'Tapez une marque, un modèle ou une référence : le catalogue remplit le reste.',
    searchLabel: 'Marque, modèle ou référence',
    searchPlaceholder: 'Ex. Ray-Ban RB3025',
    clear: 'Effacer',
    catalogCount: (n: number) => `Catalogue · ${n} ${plural(n, 'résultat', 'résultats')}`,
    searching: 'Recherche dans le catalogue...',
    nothing: 'Rien dans le catalogue. Vous pouvez saisir la marque et le modèle à la main.',
    free: (q: string) => (q ? `Saisie libre : « ${q} »` : 'Saisie libre'),
    found: 'Trouvé dans le catalogue',
    change: 'Changer',
    manualTitle: 'Saisie libre',
    backToCatalog: 'Chercher dans le catalogue',
    brand: 'Marque',
    brandPlaceholder: 'Ex. Ray-Ban',
    modelName: 'Modèle',
    modelPlaceholder: 'Ex. Aviator',
    reference: 'Référence',
    referencePlaceholder: 'Ex. RB3025-001',
    optional: 'facultatif',
    category: 'Catégorie',
    gender: 'Genre',
  },

  calibre: {
    title: 'Calibre',
    hint: "Tel que gravé à l'intérieur de la branche. Le dessin suit votre saisie.",
    known: 'Calibres connus pour ce modèle :',
    lens: 'Verre',
    bridge: 'Pont',
    temple: 'Branche',
    unit: 'mm',
    dec: (label: string) => `Diminuer ${label.toLowerCase()}`,
    inc: (label: string) => `Augmenter ${label.toLowerCase()}`,
    colorFrame: 'Coloris monture',
    colorFramePlaceholder: 'Ex. Noir brillant',
    colorLens: 'Coloris verres',
    colorLensPlaceholder: 'Ex. Vert G-15',
    material: 'Matière',
    materialPlaceholder: 'Ex. Acétate',
  },

  state: {
    title: 'État',
    hint: 'La même définition pour tous les vendeurs.',
  },

  photos: {
    title: 'Photos',
    count: (n: number, max: number) => `${n} sur ${max} · la première sert de vignette`,
    add: 'Prendre ou ajouter',
    thumb: 'Vignette',
    remove: (i: number) => `Retirer la photo ${i}`,
    alt: (i: number) => `Photo ${i}`,
    limit: 'JPG, PNG ou WEBP, 5 Mo maximum par photo.',
  },

  price: {
    title: 'Prix et description',
    price: 'Prix',
    description: 'Description',
    descriptionPlaceholder: "Décrivez l'état, les détails, les accessoires inclus...",
    minChars: '20 caractères minimum',
    counter: (n: number) => `${n} / 2000`,
    handDelivery: 'Remise en main propre possible',
    handDeliveryHint: "Votre ville sera affichée sur l'annonce.",
  },

  lot: {
    itemsTitle: 'Articles du lot',
    itemsHint: 'Une ligne par modèle, avec sa quantité.',
    item: (i: number) => `Article ${i}`,
    addItem: 'Ajouter un article',
    removeItem: (i: number) => `Retirer l'article ${i}`,
    brand: 'Marque',
    model: 'Modèle',
    reference: 'Référence',
    state: 'État',
    quantity: 'Quantité',
    priceTitle: 'Prix et description',
    totalPrice: 'Prix total du lot',
    partialSale: 'Vente partielle possible',
    partialSaleHint: 'Un confrère peut vous demander une partie du lot.',
    description: 'Description du lot',
    descriptionPlaceholder: "Décrivez le lot, l'état général, les accessoires inclus...",
    photosTitle: 'Photos',
    pieces: (n: number) => `${n} ${plural(n, 'pièce', 'pièces')}`,
  },

  preview: {
    title: 'Aperçu en direct',
    buyer: 'Vue acheteur',
    untitled: 'Votre monture',
    lotUntitled: 'Votre lot',
  },

  ready: {
    title: 'Annonce prête à',
    model: 'Modèle identifié',
    calibre: 'Calibre complet',
    state: 'État choisi',
    photo: 'Au moins 1 photo',
    price: 'Prix indiqué',
    description: 'Description de 20 caractères ou plus',
    items: 'Au moins un article complet',
    short: (pct: number) => `${pct} % prête`,
  },

  publish: "Publier l'annonce",
  publishShort: 'Publier',
  publishing: 'Publication...',
  saveChanges: 'Enregistrer les modifications',
  saving: 'Enregistrement...',
  publishHint: 'Visible tout de suite par les comptes vérifiés.',
  draftPublishHint: 'Le brouillon passe en ligne, visible par les comptes vérifiés.',
  uploadingPhotos: 'Upload des photos...',
  creating: "Création de l'annonce...",
  creatingLot: 'Création du lot...',
  updating: "Mise à jour de l'annonce...",
  error: 'Une erreur est survenue',
  fixErrors: 'Vérifiez les champs signalés.',
  /** Messages des champs (la validation reste celle des schémas zod). */
  fieldErrors: {
    model: 'Indiquez la marque et le modèle.',
    gender: 'Choisissez un genre.',
    category: 'Choisissez une catégorie.',
    state: 'Choisissez un état.',
    price: 'Indiquez un prix supérieur à 0.',
    description: 'La description doit compter entre 20 et 2000 caractères.',
    photos: 'Ajoutez entre 1 et 5 photos.',
    lotPhotos: 'Ajoutez entre 1 et 10 photos.',
    items: 'Complétez chaque article : marque, modèle, état et quantité.',
    size: 'Valeur trop longue.',
  },
  draftMissing: {
    model: 'Indiquez au moins la marque et le modèle pour enregistrer un brouillon.',
    items: 'Indiquez au moins un article complet pour enregistrer un brouillon.',
  },
}

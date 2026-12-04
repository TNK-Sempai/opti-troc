/**
 * Textes des pages d'accès : connexion, inscription (compte, dossier,
 * attente de validation), formules et retours de paiement, mot de passe
 * oublié. Les messages d'erreur de validation restent dans
 * lib/validations/auth.ts et dans les actions serveur.
 */
import { ANNUAL_PRICE_EUROS, ANNUAL_PRICE_PER_MONTH_EUROS, ANNUAL_SAVING_EUROS, EARLY_BIRD_FEE_EUROS } from '@/lib/pricing'
import { formatPrice } from '@/lib/format'

export const authCommon = {
  logoLabel: "Opti-Troc, retour à l'accueil",
  back: 'Retour',
  next: 'Continuer',
  toHome: "Retour à l'accueil",
}

export const loginCopy = {
  metaTitle: 'Connexion',
  title: 'Bon retour',
  lead: 'Connectez-vous à votre espace professionnel.',
  email: 'E-mail professionnel',
  emailPlaceholder: 'contact@optique-smith.be',
  password: 'Mot de passe',
  forgot: 'Oublié ?',
  forgotLabel: 'Mot de passe oublié ?',
  submit: 'Se connecter',
  submitting: 'Connexion...',
  noAccount: 'Pas encore de compte ?',
  createAccount: 'Créer un compte professionnel',
  reserved: "Réservé aux opticiens et magasins d'optique enregistrés.",
  resetDone: 'Votre mot de passe a été modifié. Connectez-vous avec le nouveau.',
  aside: {
    title: 'Dernières annonces',
    quote: 'Le stock dormant des uns fait les ventes des autres.',
  },
}

/** Les 4 étapes du rail vert (inscription puis dossier). */
export const signupSteps = [
  { title: 'Vous', detail: 'Identité et accès' },
  { title: 'Votre société', detail: "Numéros d'entreprise et de TVA" },
  { title: 'Votre justificatif', detail: 'Kbis, BCE, KVK ou RCS' },
  { title: 'Votre boutique', detail: 'Adresse et logo' },
] as const

export const signupCopy = {
  metaTitle: 'Créer un compte professionnel',
  railTitle: 'Créer votre compte professionnel',
  railLead: "Environ 5 minutes. Gardez votre justificatif d'entreprise à portée de main.",
  noPayTitle: 'Rien à payer maintenant',
  noPayText: 'Vous choisirez votre formule seulement après la validation de votre dossier.',
  stepOf: (n: number) => `Étape ${n} sur 4`,
  stepsLabel: "Étapes de l'inscription",
  done: 'terminée',
  current: 'en cours',
  already: 'Déjà inscrit ?',
  login: 'Se connecter',
}

export const registerCopy = {
  title: 'Qui êtes-vous ?',
  civility: 'Civilité',
  civilities: [
    { value: 'mrs', label: 'Madame' },
    { value: 'mr', label: 'Monsieur' },
  ] as const,
  firstName: 'Prénom',
  firstNamePlaceholder: 'Jean',
  lastName: 'Nom',
  lastNamePlaceholder: 'Dupont',
  email: 'E-mail professionnel',
  emailPlaceholder: 'contact@optique-smith.be',
  password: 'Mot de passe',
  passwordHint: 'Au moins 8 caractères, dont une majuscule et un chiffre.',
  confirmPassword: 'Confirmer le mot de passe',
  submitting: 'Création du compte...',
}

type CountryCode = 'FR' | 'BE' | 'NL' | 'LU'

export const onboardingCountries: { value: CountryCode; label: string }[] = [
  { value: 'FR', label: 'France' },
  { value: 'BE', label: 'Belgique' },
  { value: 'NL', label: 'Pays-Bas' },
  { value: 'LU', label: 'Luxembourg' },
]

/** Libellés et exemples selon le pays (texte seulement, la validation ne change pas). */
export const companyIdByCountry: Record<
  CountryCode,
  { label: string; placeholder: string; vatPlaceholder: string; document: string }
> = {
  FR: { label: 'SIREN', placeholder: '123 456 789', vatPlaceholder: 'FR12123456789', document: 'un extrait Kbis de moins de 3 mois' },
  BE: { label: 'N° BCE', placeholder: '0123.456.789', vatPlaceholder: 'BE0123456789', document: 'un extrait de la BCE' },
  NL: { label: 'N° KVK', placeholder: '12345678', vatPlaceholder: 'NL123456789B01', document: 'un extrait du KVK' },
  LU: { label: 'N° RCS', placeholder: 'B123456', vatPlaceholder: 'LU12345678', document: 'un extrait du RCS' },
}

export const onboardingCopy = {
  metaTitle: 'Votre dossier professionnel',
  company: {
    title: 'Votre société',
    companyName: 'Nom de la société',
    companyNamePlaceholder: 'Optique Smith',
    country: 'Pays',
    companyNumber: "Numéro d'entreprise",
    companyNumberPlaceholder: 'BCE / KVK / RCS...',
    vatNumber: 'N° de TVA',
    vatPlaceholder: 'BE0123456789',
    phone: 'Téléphone de la boutique',
    phonePlaceholder: '+32 2 123 45 67',
  },
  document: {
    title: 'Votre justificatif',
    intro: (document: string) =>
      `Un document officiel récent au nom de la société : ${document}. PDF, JPG ou PNG, 5 Mo maximum.`,
    defaultDocument: 'extrait Kbis, BCE, KVK ou RCS',
    drop: 'Glissez le fichier ici ou choisissez-le',
    dropHint: 'Depuis un téléphone, vous pouvez aussi le prendre en photo.',
    remove: (name: string) => `Retirer ${name}`,
  },
  shop: {
    title: 'Votre boutique',
    address: 'Adresse de la boutique',
    addressPlaceholder: 'Rue de la Loi 16',
    postalCode: 'Code postal',
    postalCodePlaceholder: '1000',
    city: 'Ville',
    cityPlaceholder: 'Bruxelles',
    logo: 'Logo ou photo de profil',
    logoHint: 'Affiché à côté de vos annonces. JPG, PNG ou WEBP, 5 Mo maximum.',
    logoChoose: 'Choisir',
    logoChange: 'Changer',
    optional: 'Facultatif : horaires et photos de la boutique',
    hours: "Horaires d'ouverture",
    hoursHint: 'Ajoutez vos horaires jour par jour',
    photos: 'Photos de la boutique',
    photosHint: "Jusqu'à 3 photos de votre point de vente. JPG, PNG ou WEBP, 5 Mo maximum chacune.",
    photosDrop: 'Glissez les photos ici ou choisissez-les',
    terms: {
      before:
        "Je certifie l'exactitude des informations et documents fournis. J'ai compris que l'accès à Opti-Troc nécessite la validation de mon dossier, puis la souscription d'un abonnement payant selon les ",
      link: 'CGV',
      after: '.',
    },
    submit: 'Envoyer mon dossier',
    submitting: 'Finalisation...',
  },
  progress: {
    document: 'Upload du document officiel...',
    logo: 'Upload du logo...',
    photos: (n: number) => `Upload des photos (${n})...`,
    finishing: 'Finalisation...',
  },
}

/** Page d'attente après l'envoi du dossier (textes existants). */
export const pendingCopy = {
  metaTitle: 'Validation en cours',
  title: 'Validation en cours',
  lead: 'Votre dossier est en cours de vérification. Une fois validé, vous recevrez un email pour choisir votre formule.',
  items: [
    { title: 'Documents reçus', text: 'Notre équipe vérifie vos informations et documents' },
    { title: 'Délai de validation', text: 'Vous recevrez une réponse sous 24-48 heures' },
    { title: 'Notification par email', text: 'Nous vous préviendrons dès que votre compte sera validé' },
  ],
  hello: (name: string) => `Bonjour ${name}, merci pour votre patience !`,
  logout: 'Se déconnecter',
}

export const plansCopy = {
  metaTitle: 'Choisir sa formule',
  validated: 'Dossier validé',
  eyebrow: 'Dernière étape',
  title: 'Choisissez votre formule',
  lead: 'Tout est inclus dans chaque formule : annonces illimitées, recherches, messagerie. Aucune commission sur vos ventes.',
  plansLabel: 'Formules',
  launch: {
    name: 'Offre de lancement',
    places: (n: number) => (n > 1 ? `${n} places restantes` : `${n} place restante`),
    descFree:
      `${formatPrice(EARLY_BIRD_FEE_EUROS)} offerts à la souscription, puis 90 jours d'essai et bascule automatique sur l'annuel. Une place par n° de TVA. Carte bancaire demandée dans tous les cas.`,
    descPaid:
      `${formatPrice(EARLY_BIRD_FEE_EUROS)} à la souscription, puis 90 jours d'essai et bascule automatique sur l'annuel. Une place par n° de TVA. Carte bancaire demandée dans tous les cas.`,
    per: "puis 90 jours d'essai",
    after: (date: string) =>
      `Puis ${formatPrice(ANNUAL_PRICE_EUROS)} par an à partir du ${date}, sauf résiliation avant cette date depuis votre profil. Vous serez prévenu 3 jours avant.`,
  },
  annual: {
    name: 'Annuel',
    desc: `Le plus avantageux sur la durée, soit ${formatPrice(ANNUAL_PRICE_PER_MONTH_EUROS)} par mois. Économisez ${formatPrice(ANNUAL_SAVING_EUROS)} par rapport au mensuel.`,
    per: 'par an',
    after: 'Renouvelé chaque année, résiliable à tout moment.',
    promoAfter: (percent: string, price: string) =>
      `${percent} % de réduction sur la première année : ${price} €, puis ${formatPrice(ANNUAL_PRICE_EUROS)} par an. Résiliable à tout moment.`,
  },
  monthly: {
    name: 'Mensuel',
    desc: 'Sans engagement, pour essayer à votre rythme.',
    per: 'par mois',
    after: 'Prélevé chaque mois, résiliable à tout moment.',
  },
  promo: {
    open: 'Vous avez un code promo ?',
    label: 'Code promo',
    placeholder: 'CODE',
    apply: 'Appliquer',
    remove: 'Retirer le code',
    applied: (percent: string, price: string) =>
      `${percent} % de réduction sur la première année : ${price} €, puis ${formatPrice(ANNUAL_PRICE_EUROS)} par an`,
    notCombinable: "Un code promo ne se cumule pas avec l'offre de lancement.",
  },
  includedTitle: 'Inclus dans toutes les formules',
  included: [
    'Annonces illimitées',
    "Ventes à l'unité et en lots",
    'Recherches de modèles',
    'Messagerie entre confrères',
    'Profil entreprise vérifié',
    'Aucune commission',
  ],
  summary: {
    title: 'Récapitulatif',
    vat: 'TVA',
    today: "Aujourd'hui",
    pay: 'Payer avec Stripe',
    redirecting: 'Redirection...',
    secure: 'Paiement sécurisé. Résiliable depuis votre profil.',
    rules: 'Conditions et règlement de la plateforme',
  },
}

/** Retours de Stripe (textes existants). */
export const checkoutReturnCopy = {
  waiting: {
    title: 'Paiement en cours de confirmation',
    text: 'Nous attendons la confirmation de Stripe. Cette page se met à jour automatiquement.',
  },
  confirmed: {
    title: 'Paiement confirmé !',
    textOpen: 'Votre abonnement est enregistré et votre accès à Opti-Troc est ouvert.',
    textPending: 'Votre abonnement est enregistré. Votre dossier est maintenant en cours de validation.',
    emailTitle: 'Email de confirmation',
    emailText: 'Un récapitulatif de votre abonnement a été envoyé par Stripe à votre adresse email.',
    reviewTitle: 'Validation en cours',
    reviewText: 'Notre équipe examine votre dossier. Vous recevrez une réponse sous 24 à 48 h.',
    toDashboard: 'Accéder à mon tableau de bord',
    toPending: 'Suivre ma validation',
  },
  cancelled: {
    title: 'Paiement annulé',
    text: "Aucun montant n'a été débité. Vous pouvez choisir une formule à tout moment.",
    note: "Votre dossier d'inscription est enregistré. Il vous suffit de souscrire à une formule pour finaliser votre accès à la plateforme.",
    cta: 'Choisir une formule',
  },
}

export const forgotPasswordCopy = {
  metaTitle: 'Mot de passe oublié',
  title: 'Mot de passe oublié',
  lead: 'Indiquez votre e-mail professionnel : nous vous envoyons un lien pour choisir un nouveau mot de passe.',
  email: 'E-mail professionnel',
  emailPlaceholder: 'contact@optique-smith.be',
  submit: 'Envoyer le lien',
  submitting: 'Envoi...',
  sent: 'Si un compte existe pour cette adresse, vous allez recevoir un lien.',
  sentHint: "Pensez à regarder dans les courriers indésirables. Le lien n'est valable que peu de temps.",
  backToLogin: 'Retour à la connexion',
}

export const resetPasswordCopy = {
  metaTitle: 'Nouveau mot de passe',
  title: 'Nouveau mot de passe',
  lead: 'Choisissez le mot de passe de votre espace professionnel.',
  password: 'Nouveau mot de passe',
  passwordHint: 'Au moins 8 caractères, dont une majuscule et un chiffre.',
  confirmPassword: 'Confirmer le mot de passe',
  submit: 'Enregistrer le mot de passe',
  submitting: 'Enregistrement...',
  error: "Le mot de passe n'a pas pu être modifié. Réessayez ou demandez un nouveau lien.",
  samePassword: "Le nouveau mot de passe doit être différent de l'ancien.",
  expiredTitle: 'Lien expiré ou invalide',
  expiredText:
    "Ce lien n'est plus valable : il a peut-être déjà servi, expiré, ou été ouvert dans un autre navigateur que celui de la demande.",
  restart: 'Demander un nouveau lien',
}

/** Textes de la page Contact. Le formulaire garde sa logique (app/actions/contact.ts). */
import { CONTACT_EMAIL } from '@/lib/copy/common'

/**
 * Sujets du formulaire : identifiant enregistré en base
 * (contact_messages.subject), libellé affiché. Avant la migration
 * 20261205120000_contact_subject_keys.sql, la base contenait les libellés :
 * contactSubjectLabel() affiche aussi ces anciennes valeurs telles quelles.
 */
export const CONTACT_SUBJECTS = [
  { value: 'signup', label: 'Inscription' },
  { value: 'subscription', label: 'Abonnement' },
  { value: 'listing', label: 'Une annonce' },
  { value: 'other', label: 'Autre' },
] as const

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]['value']

export function isContactSubject(value: unknown): value is ContactSubject {
  return CONTACT_SUBJECTS.some((s) => s.value === value)
}

/** Libellé d'un sujet ; une ancienne valeur (libellé, texte libre) est rendue telle quelle. */
export function contactSubjectLabel(value: string | null | undefined): string {
  return CONTACT_SUBJECTS.find((s) => s.value === value)?.label ?? value ?? ''
}

export const contactMeta = {
  title: 'Contact',
  description:
    'Une question sur l’inscription, l’abonnement ou une annonce ? Écrivez à l’équipe Opti-Troc par le formulaire ou à contact@opti-troc.com.',
} as const

export const contactCopy = {
  eyebrow: 'Contact',
  title: 'Une question ? Écrivez-nous.',
  form: {
    label: 'Formulaire de contact',
    name: 'Nom',
    email: 'E-mail',
    company: 'Entreprise (facultatif)',
    subject: 'Sujet',
    subjects: CONTACT_SUBJECTS,
    message: 'Message',
    submit: 'Envoyer',
    sending: 'Envoi en cours...',
    success: 'Message envoyé avec succès ! Nous vous répondrons dans les plus brefs délais.',
    errorFallback: 'Erreur lors de l’envoi',
  },
  email: { label: 'E-mail', value: CONTACT_EMAIL },
  phone: { label: 'Téléphone', value: '+32 465 18 68 66', href: 'tel:+32465186866' },
  priority: {
    title: 'Membres abonnés : support prioritaire',
    text: 'Connecté à votre compte, votre message est signalé en priorité à l’équipe.',
  },
  asideLabel: 'Coordonnées et questions fréquentes',
  faqTitle: 'Questions fréquentes',
  faq: [
    {
      q: 'Qui peut s’inscrire ?',
      a: 'Les opticiens et magasins d’optique enregistrés en France, Belgique, Pays-Bas ou Luxembourg, avec un justificatif officiel d’immatriculation (par exemple Kbis, BCE, KVK ou RCS).',
    },
    {
      q: 'Combien de temps pour valider mon dossier ?',
      a: 'Sous 24 à 48 h. Vous recevez un e-mail dès que votre dossier est validé.',
    },
    {
      q: 'Quand dois-je payer ?',
      a: 'Seulement après la validation de votre dossier. Vous choisissez alors votre formule.',
    },
    {
      q: 'Opti-Troc prend-il une commission ?',
      a: 'Non. L’abonnement couvre tout, le prix de vente vous revient entièrement.',
    },
    {
      q: 'Comment se passe le paiement entre confrères ?',
      a: 'Vous le réglez directement entre vous, par le moyen de votre choix.',
    },
    {
      q: 'Puis-je résilier ?',
      a: 'Oui, depuis Mon profil, bouton « Gérer mon abonnement », à tout moment.',
    },
  ],
} as const

/**
 * Formulaire de contact : identifiants des sujets (enregistrés en base dans
 * contact_messages.subject) et codes d'erreur renvoyés par l'action serveur.
 * Les libellés affichés sont dans messages/<langue>.json (contact) ; ceux
 * de l'admin et de l'e-mail à l'équipe, en français, dans lib/copy/admin.ts.
 */
export const CONTACT_SUBJECT_KEYS = ['signup', 'subscription', 'listing', 'other'] as const

export type ContactSubject = (typeof CONTACT_SUBJECT_KEYS)[number]

export function isContactSubject(value: unknown): value is ContactSubject {
  return (CONTACT_SUBJECT_KEYS as readonly unknown[]).includes(value)
}

/** Codes d'erreur de submitContactMessage, traduits par le formulaire (contactCopy.form.errors). */
export type ContactErrorCode = 'required' | 'sendFailed'

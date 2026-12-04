'use server'

import { after } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { hasActiveSubscription } from '@/lib/subscription'
import { logError } from '@/lib/logger'
import { notifyAdminContactMessage } from '@/lib/notifications/discord'
import { CONTACT_INBOX, sendEmail } from '@/lib/email'
import { escapeHtml, escapeHtmlMultiline } from '@/lib/html'
import { contactSubjectLabel } from '@/lib/copy/admin'
import { isContactSubject, type ContactErrorCode } from '@/lib/contact'

/** Format d'adresse minimal : sert à décider si on la met en reply-to. */
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

type ContactData = {
  name: string
  email: string
  company: string | null
  subject: string
  message: string
}

/**
 * Copie du message vers la boîte de l'équipe. Tout le contenu saisi est
 * échappé. sendEmail ne lève jamais : un échec est seulement journalisé.
 */
async function emailContactMessage(data: ContactData): Promise<void> {
  const senderEmail = data.email.trim()
  // Une adresse invalide en reply-to ferait refuser tout l'envoi par Resend :
  // dans ce cas on garde le reply-to par défaut, l'adresse reste dans le corps.
  const replyTo = EMAIL_PATTERN.test(senderEmail) ? senderEmail : undefined

  // Objet d'email : libellé du sujet (l'équipe lit le français), sans
  // retour à la ligne, longueur bornée.
  const subjectLine = contactSubjectLabel(data.subject).replace(/[\r\n]+/g, ' ').trim().slice(0, 150)

  await sendEmail({
    context: 'contact-message',
    to: CONTACT_INBOX,
    replyTo,
    subject: `Nouveau message de contact : ${subjectLine}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #1a2332; font-size: 20px;">Nouveau message de contact</h1>
          <p><strong>Nom :</strong> ${escapeHtml(data.name)}</p>
          <p><strong>Email :</strong> ${escapeHtml(senderEmail)}</p>
          ${data.company ? `<p><strong>Entreprise :</strong> ${escapeHtml(data.company)}</p>` : ''}
          <p><strong>Sujet :</strong> ${escapeHtml(contactSubjectLabel(data.subject))}</p>
          <div style="background: #f4f4f4; padding: 16px; border-radius: 8px; margin: 20px 0;">
            ${escapeHtmlMultiline(data.message)}
          </div>
          <p style="font-size: 12px; color: #666;">
            ${replyTo ? "Répondez directement à cet email pour écrire à l'expéditeur." : "Adresse de l'expéditeur invalide : la réponse directe n'est pas configurée."}
          </p>
        </div>
      </body>
      </html>
    `,
  })
}

/**
 * Support prioritaire : l'expéditeur est connecté et son abonnement est
 * actif ou en essai. Ne lève jamais : en cas d'erreur, message normal.
 */
async function isSubscribedSender(): Promise<boolean> {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return false
    const { data: profile, error } = await supabaseAdmin
      .from('user_profiles')
      .select('subscription_status')
      .eq('id', user.id)
      .maybeSingle()
    if (error) throw error
    return hasActiveSubscription(profile?.subscription_status)
  } catch (error) {
    logError('submitContactMessage.priority', error)
    return false
  }
}

export async function submitContactMessage(
  formData: FormData
): Promise<{ success: true } | { success: false; error: ContactErrorCode }> {

  const data: ContactData = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    company: formData.get('company') as string || null,
    // Identifiant du sujet (signup, subscription, listing, other) ; toute
    // autre valeur devient « other ».
    subject: isContactSubject(formData.get('subject')) ? (formData.get('subject') as string) : 'other',
    message: formData.get('message') as string,
  }

  // Validation basique
  if (!data.name || !data.email || !data.subject || !data.message) {
    return { success: false, error: 'required' }
  }

  // Clé de service : plus aucune policy sur contact_messages (lot 1, SEC-01).
  // La ligne insérée est relue : aucune ligne est une erreur, jamais un succès.
  const { data: inserted, error } = await supabaseAdmin
    .from('contact_messages')
    .insert([data])
    .select('id')

  if (error || !inserted || inserted.length === 0) {
    // console.error et non logError : ce dernier est muet en production.
    console.error('[submitContactMessage] Insertion refusée', {
      code: error?.code,
      message: error?.message ?? 'aucune ligne insérée',
    })
    return { success: false, error: 'sendFailed' }
  }

  // Message enregistré : on prévient l'équipe (Discord et email). after()
  // sort ces envois de la réponse, et aucune des deux fonctions ne lève :
  // un échec de notification ne fait pas échouer le formulaire.
  const priority = await isSubscribedSender()
  after(() => notifyAdminContactMessage({ ...data, subject: contactSubjectLabel(data.subject), priority }))
  after(() => emailContactMessage(data))

  return { success: true }
}

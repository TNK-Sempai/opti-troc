/**
 * Envoi d'emails transactionnels via Resend.
 *
 * Serveur uniquement (clé d'API). Ne pas importer depuis un composant client.
 *
 * Le SDK Resend ne lève pas d'exception quand l'API refuse un email : il
 * renvoie { data, error }. Cette fonction lit toujours ce retour et trace
 * chaque refus dans les logs. Elle ne lève jamais vers l'appelant : les
 * envois restent non bloquants.
 */
import { Resend } from 'resend'

export type SendEmailResult = { ok: true } | { ok: false; error: string }

interface SendEmailArgs {
  to: string
  subject: string
  html: string
  /** Identifiant de l'envoi dans les logs (ex. "user-validated"). */
  context: string
  /** Adresse de réponse. Par défaut : EMAIL_FROM. */
  replyTo?: string
}

/** Boîte de réception de l'équipe (formulaire de contact). */
export const CONTACT_INBOX = 'contact@opti-troc.com'

let resendClient: Resend | null = null

/** Instance unique, créée au premier envoi (une clé absente ne casse pas l'import). */
function getResend(apiKey: string): Resend {
  if (!resendClient) {
    resendClient = new Resend(apiKey)
  }
  return resendClient
}

/** Destinataire masqué pour les logs : première lettre et domaine. */
function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!domain) return '***'
  return `${local.charAt(0)}***@${domain}`
}

export async function sendEmail({
  to,
  subject,
  html,
  context,
  replyTo,
}: SendEmailArgs): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY
  const fromAddress = process.env.EMAIL_FROM

  if (!apiKey || !fromAddress) {
    const missing = [!apiKey && 'RESEND_API_KEY', !fromAddress && 'EMAIL_FROM'].filter(Boolean)
    console.error(`[email.${context}] Envoi impossible : variable(s) manquante(s)`, {
      missing,
      to: maskEmail(to),
    })
    return { ok: false, error: `Configuration email manquante : ${missing.join(', ')}` }
  }

  try {
    const { error } = await getResend(apiKey).emails.send({
      from: `Opti-Troc <${fromAddress}>`,
      to,
      subject,
      html,
      replyTo: replyTo ?? fromAddress,
    })

    if (error) {
      console.error(`[email.${context}] Envoi refusé par Resend`, {
        context,
        name: error.name,
        statusCode: error.statusCode,
        message: error.message,
        to: maskEmail(to),
      })
      return { ok: false, error: error.message }
    }

    return { ok: true }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[email.${context}] Exception lors de l'envoi`, {
      context,
      name: err instanceof Error ? err.name : null,
      statusCode: null,
      message,
      to: maskEmail(to),
    })
    return { ok: false, error: message }
  }
}

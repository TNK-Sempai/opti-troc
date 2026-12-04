'use server'

import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { errorCode } from '@/i18n/error-text'
import { forgotPasswordSchema } from '@/lib/validations/auth'
import { PASSWORD_RESET_CALLBACK_PATH } from '@/lib/password-reset'

/**
 * Envoie le lien de réinitialisation. La réponse est la même que l'adresse
 * ait un compte ou non : on ne révèle jamais si un e-mail est inscrit.
 */
export async function requestPasswordReset(
  email: string
): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = forgotPasswordSchema.safeParse({ email })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? 'emailInvalid' }
  }

  // 5 demandes / 10 min par IP (Supabase limite aussi l'envoi de son côté).
  const ip = getClientIp(await headers())
  const limit = rateLimit(`forgot-password:${ip}`, 5, 10 * 60 * 1000)
  if (!limit.success) {
    return { success: false, error: errorCode('tooManyRequests', limit.retryAfterSeconds) }
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  try {
    // Client de session : le vérificateur PKCE est gardé dans un cookie de
    // ce navigateur, la route de rappel en a besoin pour ouvrir la session.
    const supabase = await createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${appUrl}${PASSWORD_RESET_CALLBACK_PATH}`,
    })
    if (error) {
      // Journalisé sans l'adresse. Réponse neutre malgré tout.
      console.error('[requestPasswordReset] Envoi refusé par Supabase', {
        code: error.code,
        status: error.status,
        message: error.message,
      })
    }
  } catch (error) {
    console.error('[requestPasswordReset] Erreur inattendue', {
      message: error instanceof Error ? error.message : String(error),
    })
  }

  return { success: true }
}

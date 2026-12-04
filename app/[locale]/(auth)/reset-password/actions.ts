'use server'

import { cookies } from 'next/headers'
import { localeRedirect } from '@/i18n/server'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { resetPasswordSchema } from '@/lib/validations/auth'
import { resetPasswordCopy } from '@/lib/copy/auth'
import { PASSWORD_RESET_COOKIE } from '@/lib/password-reset'

/**
 * Enregistre le nouveau mot de passe. Exige la session ouverte par le lien
 * de l'e-mail (cookie posé par la route de rappel). Ensuite : déconnexion
 * et retour à la connexion avec un message de succès.
 */
export async function updatePassword(
  password: string,
  confirmPassword: string
): Promise<{ success: false; error: string; expired?: boolean }> {
  const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? resetPasswordCopy.error }
  }

  const cookieStore = await cookies()
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user || cookieStore.get(PASSWORD_RESET_COOKIE)?.value !== '1') {
    return { success: false, error: resetPasswordCopy.expiredTitle, expired: true }
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    console.error('[updatePassword] Modification refusée', {
      userId: user.id,
      code: error.code,
      status: error.status,
      message: error.message,
    })
    // Supabase refuse par exemple un mot de passe identique à l'ancien.
    return {
      success: false,
      error: error.code === 'same_password' ? resetPasswordCopy.samePassword : resetPasswordCopy.error,
    }
  }

  cookieStore.delete(PASSWORD_RESET_COOKIE)
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  return localeRedirect('/login?reset=ok')
}

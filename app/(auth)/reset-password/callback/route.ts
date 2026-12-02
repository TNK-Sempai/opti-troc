import { type NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { PASSWORD_RESET_COOKIE, PASSWORD_RESET_COOKIE_MAX_AGE } from '@/lib/password-reset'

/**
 * Retour du lien de réinitialisation envoyé par Supabase. Le projet n'avait
 * pas de route de rappel d'authentification : celle-ci ne sert qu'au mot de
 * passe oublié. Le code est échangé contre une session, puis on affiche le
 * formulaire du nouveau mot de passe. Lien expiré, déjà utilisé ou ouvert
 * dans un autre navigateur : la page affiche un message et un lien pour
 * recommencer.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const target = new URL('/reset-password', request.url)

  if (!code) {
    target.searchParams.set('lien', 'invalide')
    return NextResponse.redirect(target)
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('[reset-password/callback] Échange du code refusé', {
      code: error.code,
      status: error.status,
      message: error.message,
    })
    target.searchParams.set('lien', 'invalide')
    return NextResponse.redirect(target)
  }

  const cookieStore = await cookies()
  cookieStore.set(PASSWORD_RESET_COOKIE, '1', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: PASSWORD_RESET_COOKIE_MAX_AGE,
  })

  return NextResponse.redirect(target)
}

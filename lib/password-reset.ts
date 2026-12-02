/**
 * Réinitialisation du mot de passe : constantes partagées entre la route de
 * rappel (app/(auth)/reset-password/callback), la page et l'action.
 *
 * Le lien de l'e-mail Supabase revient sur la route de rappel avec un code
 * (flux PKCE de @supabase/ssr). La route l'échange contre une session puis
 * pose ce cookie court : seule une session ouverte par un lien de
 * réinitialisation peut changer le mot de passe sans l'ancien.
 */
export const PASSWORD_RESET_COOKIE = 'ot_password_reset'

/** Durée de validité du cookie après l'ouverture du lien, en secondes. */
export const PASSWORD_RESET_COOKIE_MAX_AGE = 15 * 60

export const PASSWORD_RESET_CALLBACK_PATH = '/reset-password/callback'

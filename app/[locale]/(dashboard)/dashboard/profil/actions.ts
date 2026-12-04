'use server'

import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { logError } from '@/lib/logger'
import { rateLimit, tooManyRequestsMessage } from '@/lib/rate-limit'
import { editableProfileSchema, type EditableProfileValues } from '@/lib/validations/profile'
import { resetPasswordSchema } from '@/lib/validations/auth'
import { getErrorText } from '@/i18n/server'
import { profileCopy } from '@/lib/copy/espace'

export async function updateProfile(data: EditableProfileValues) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Non authentifié' }
    }

    // Revalidation côté serveur : le client peut toujours contourner le zod du navigateur.
    // Le schéma ne contient ni la société, ni le numéro d'entreprise, ni la TVA :
    // ces clés sont retirées si elles sont envoyées.
    const parsed = editableProfileSchema.safeParse(data)
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? 'Données invalides',
      }
    }

    const v = parsed.data

    // Whitelist stricte des colonnes modifiables : status, role, subscription_*,
    // stripe_customer_id et is_early_adopter ne sont pas éditables ici, pas plus
    // que les données vérifiées (company_name, company_number, vat_number).
    const { error } = await supabaseAdmin
      .from('user_profiles')
      .update({
        civility: v.civility,
        first_name: v.firstName,
        last_name: v.lastName,
        contact_name: `${v.firstName} ${v.lastName}`,
        phone: v.phone,
        shop_address: v.shopAddress,
        city: v.city,
        postal_code: v.postalCode,
        country: v.country,
        opening_hours: v.openingHours ?? [],
        profile_photo_url: v.profilePhotoUrl || null,
        shop_photos: v.shopPhotos ?? [],
        updated_at: new Date().toISOString(),
      })
      // L'id vient de la session, jamais du payload client.
      .eq('id', user.id)

    if (error) {
      logError('updateProfile', error)
      return { success: false, error: 'Erreur lors de la mise à jour du profil' }
    }

    revalidatePath('/dashboard/profil')
    // L'aperçu affiche le prénom, l'en-tête du site les initiales.
    revalidatePath('/dashboard', 'layout')

    return { success: true }
  } catch (error) {
    logError('updateProfile', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Une erreur est survenue',
    }
  }
}

const s = profileCopy.security

/**
 * Changement du mot de passe depuis le profil. Le mot de passe actuel est
 * vérifié par une reconnexion sur un client sans session (les cookies du
 * navigateur ne bougent pas), puis le nouveau est enregistré sur la session.
 * Mêmes règles que /reset-password (resetPasswordSchema).
 */
export async function changePassword(
  currentPassword: string,
  password: string,
  confirmPassword: string
): Promise<{ success: true } | { success: false; error: string; field?: 'currentPassword' }> {
  if (!currentPassword) {
    return { success: false, error: s.currentRequired, field: 'currentPassword' }
  }
  const parsed = resetPasswordSchema.safeParse({ password, confirmPassword })
  if (!parsed.success) {
    // Les messages du schéma sont des codes (validation.<code>) : traduits ici.
    return { success: false, error: (await getErrorText(parsed.error.issues[0]?.message)) || s.error }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user?.email) {
    return { success: false, error: 'Non authentifié' }
  }

  // 5 essais / 10 min par compte : la vérification du mot de passe actuel
  // ne doit pas servir à en deviner un.
  const limit = rateLimit(`change-password:${user.id}`, 5, 10 * 60 * 1000)
  if (!limit.success) {
    return { success: false, error: tooManyRequestsMessage(limit.retryAfterSeconds) }
  }

  const verifier = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  )
  const { error: signInError } = await verifier.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  })
  if (signInError) {
    console.error('[changePassword] Mot de passe actuel refusé', {
      userId: user.id,
      code: signInError.code,
      status: signInError.status,
    })
    return {
      success: false,
      error: signInError.code === 'invalid_credentials' ? s.wrongCurrent : s.error,
      field: signInError.code === 'invalid_credentials' ? 'currentPassword' : undefined,
    }
  }
  // Ferme seulement la session ouverte pour la vérification.
  await verifier.auth.signOut({ scope: 'local' })

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password })
  if (error) {
    console.error('[changePassword] Modification refusée', {
      userId: user.id,
      code: error.code,
      status: error.status,
      message: error.message,
    })
    return { success: false, error: error.code === 'same_password' ? s.samePassword : s.error }
  }

  return { success: true }
}

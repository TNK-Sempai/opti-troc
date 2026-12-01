'use server'

import { after } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { notifyAdminContactMessage } from '@/lib/notifications/discord'

export async function submitContactMessage(formData: FormData) {

  const data = {
    name: formData.get('name') as string,
    email: formData.get('email') as string,
    company: formData.get('company') as string || null,
    subject: formData.get('subject') as string,
    message: formData.get('message') as string,
  }

  // Validation basique
  if (!data.name || !data.email || !data.subject || !data.message) {
    return { success: false, error: 'Tous les champs requis doivent être remplis' }
  }

  const { error } = await supabaseAdmin
    .from('contact_messages')
    .insert([data])

  if (error) {
    logError('submitContactMessage', error)
    return { success: false, error: 'Erreur lors de l\'envoi du message' }
  }

  // Message enregistré : on prévient les admins. after() sort la latence
  // Discord de la réponse, et la fonction ne lève jamais : un échec de
  // notification ne fait pas échouer le formulaire.
  after(() => notifyAdminContactMessage(data))

  return { success: true }
}

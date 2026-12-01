'use server'

import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { Resend } from 'resend'
import { after } from 'next/server'
import { notifyAdminOnboardingCompleted } from '@/lib/notifications/discord'
import { getLaunchOfferStatus } from '@/lib/launch-offer'

const resend = new Resend(process.env.RESEND_API_KEY!)

interface OnboardingData {
  companyName: string
  country: 'BE' | 'NL' | 'LU' | 'FR' | 'CH'
  companyNumber: string
  vatNumber: string
  phone: string
  officialDocumentUrl: string
  shopAddress: string
  city: string
  postalCode: string
  openingHours?: Array<{ day: string; hours: string }>
  logoUrl?: string
  shopPhotosUrls?: string[]
  /** Case "Je certifie... abonnement payant selon les CGV", obligatoire. */
  acceptedTerms: boolean
}

/** Mention fiscale sous les prix. À aligner avec VAT_MENTION de app/actions/users.ts. */
const VAT_MENTION = 'TVA non applicable, régime de franchise'

export async function completeOnboarding(data: OnboardingData) {
  try {
    // Revérification serveur de la case à cocher : le client peut être
    // contourné, on refuse avant toute écriture.
    if (data.acceptedTerms !== true) {
      return {
        success: false,
        error:
          "Veuillez certifier l'exactitude de vos informations et accepter les conditions pour envoyer votre dossier.",
      }
    }

    const supabase = await createClient()

    // Récupérer l'utilisateur connecté
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      throw new Error('Non authentifié')
    }

    const userId = user.id

    // Lire le compteur early adopters pour is_early_adopter (éligibilité).
    // Il n'est plus incrémenté ici : le comptage passera au paiement.
    // La ligne id=1 est le singleton ciblé par le RPC increment_early_adopters
    // (WHERE id = 1).
    // maybeSingle() et non single() : ce dernier renvoie une erreur quand la
    // ligne est absente, alors qu'ici c'est un cas légitime.
    let { data: promoData } = await supabaseAdmin
      .from('promo_counter')
      .select('early_adopters_count, max_early_adopters')
      .eq('id', 1)
      .maybeSingle()

    // Première utilisation : on amorce le compteur.
    if (!promoData) {
      const { data: created, error: createError } = await supabaseAdmin
        .from('promo_counter')
        .insert({ id: 1, early_adopters_count: 0, max_early_adopters: 500 })
        .select('early_adopters_count, max_early_adopters')
        .single()

      if (createError) {
        console.error('[completeOnboarding] Échec init promo_counter', {
          code: createError.code,
          message: createError.message,
          details: createError.details,
          hint: createError.hint,
        })
      } else {
        promoData = created
      }
    }

    const isEarlyAdopter = (promoData?.early_adopters_count || 0) < (promoData?.max_early_adopters || 500)

    // Mettre à jour le profil avec toutes les infos
    const profileUpdate: Record<string, unknown> = {
      // Dossier envoyé : en attente de validation admin. Le paiement vient
      // après la validation (plus de passage par awaiting_payment).
      status: 'pending',
      company_name: data.companyName,
      country: data.country,
      company_number: data.companyNumber,
      vat_number: data.vatNumber,
      phone: data.phone,
      shop_address: data.shopAddress,
      city: data.city,
      postal_code: data.postalCode,
      opening_hours: data.openingHours || [],
      is_early_adopter: isEarlyAdopter,
    }

    // Les images sont optionnelles : sans nouvel upload on ne touche pas aux
    // colonnes, plutôt que d'écraser d'éventuelles valeurs existantes par vide.
    if (data.logoUrl) {
      profileUpdate.profile_photo_url = data.logoUrl
    }
    if (data.shopPhotosUrls && data.shopPhotosUrls.length > 0) {
      profileUpdate.shop_photos = data.shopPhotosUrls
    }

    const { error: updateError } = await supabaseAdmin
      .from('user_profiles')
      .update(profileUpdate)
      .eq('id', userId)

    if (updateError) {
      // console.error et non logError : ce dernier est silencieux en production
      // (lib/logger.ts), or c'est là que la cause doit être lisible.
      console.error('[completeOnboarding] Échec update user_profiles', {
        userId,
        code: updateError.code,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint,
        columns: Object.keys(profileUpdate),
      })
      throw new Error('Erreur lors de la mise à jour du profil')
    }

    // Créer l'entrée pour le document officiel
    const { error: docError } = await supabaseAdmin
      .from('user_documents')
      .insert({
        user_id: userId,
        document_type: 'official',
        document_url: data.officialDocumentUrl,
        status: 'pending',
      })

    if (docError) {
      console.error('[completeOnboarding] Échec insert user_documents', {
        userId,
        code: docError.code,
        message: docError.message,
        details: docError.details,
        hint: docError.hint,
      })
      throw new Error('Erreur lors de l\'enregistrement du document')
    }

    // Récupérer les infos du profil pour l'email
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('contact_name, first_name')
      .eq('id', userId)
      .single()

    // L'email n'annonce l'offre de lancement que si l'utilisateur peut
    // encore la prendre (places, n° de TVA). is_early_adopter, écrit plus
    // haut, n'est plus utilisé pour cette décision.
    const launchOffer = await getLaunchOfferStatus({ userId, vat: data.vatNumber })

    // Envoyer email de confirmation
    try {
      await resend.emails.send({
        from: `Opti-Troc <${process.env.EMAIL_FROM}>`,
        to: user.email!,
        subject: 'Dossier reçu, réponse sous 24 à 48 h - Opti-Troc',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { text-align: center; padding: 20px 0; }
              .notice { background: #f0fdf4; padding: 16px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #22c55e; }
              .small { font-size: 13px; color: #666; }
              .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 12px; color: #666; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="color: #1a2332;">Dossier reçu</h1>
              </div>

              <p>Bonjour ${profile?.first_name || profile?.contact_name || ''},</p>
              <p>Merci, nous avons bien reçu votre dossier. <strong>Notre équipe vous répond sous 24 à 48 h.</strong></p>

              <div class="notice">
                <strong>Rien n'est payé avant la validation.</strong>
              </div>

              <h2>Prochaines étapes :</h2>
              <ol>
                <li><strong>Vérification de votre dossier</strong> : notre équipe contrôle vos informations et documents.</li>
                <li><strong>Validation</strong> : vous recevez un email dès que votre compte est validé.</li>
                <li>
                  <strong>Choix de votre formule</strong> :
                  <ul>
                    ${launchOffer.available ? `<li>Offre de lancement : 3 euros aujourd'hui, 90 jours d'essai, puis 129 euros par an, résiliable à tout moment</li>` : ''}
                    <li>Mensuel : 14,99 euros par mois</li>
                  </ul>
                  <span class="small">${VAT_MENTION}.</span>
                </li>
                <li><strong>Accès</strong> : créez vos annonces et commencez à vendre.</li>
              </ol>

              <p>À très bientôt,<br><strong>L'équipe Opti-Troc</strong></p>

              <div class="footer">
                <p>Opti-troc - Marketplace B2B pour opticiens professionnels</p>
              </div>
            </div>
          </body>
          </html>
        `,
      })
    } catch (emailError) {
      // Pas bloquant : le profil est déjà enregistré.
      console.error('[completeOnboarding] Envoi email échoué', {
        userId,
        message: emailError instanceof Error ? emailError.message : String(emailError),
      })
    }

    // Statut 'pending' écrit et document enregistré : les admins ont un
    // dossier à valider.
    // after() sort la latence Discord de la réponse ; la fonction ne lève
    // jamais, un échec Discord ne peut donc pas bloquer l'onboarding.
    after(() =>
      notifyAdminOnboardingCompleted({
        userId,
        companyName: data.companyName,
        country: data.country,
      })
    )

    return {
      success: true,
      isEarlyAdopter,
    }
  } catch (error) {
    // L'erreur peut venir de GoTrue (AuthError : code/status) ou de PostgREST
    // (PostgrestError : code/details/hint) — on extrait ce qui est présent.
    const err = error as {
      code?: string
      message?: string
      details?: string
      hint?: string
      status?: number
    }

    console.error('[completeOnboarding] Échec de l\'onboarding', {
      code: err?.code,
      message: err?.message ?? String(error),
      details: err?.details,
      hint: err?.hint,
      status: err?.status,
    })

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Une erreur est survenue',
    }
  }
}
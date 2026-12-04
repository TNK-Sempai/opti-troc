import { supabaseAdmin } from '@/lib/supabase/admin'
import { formatDate } from '@/lib/format'

/** Or Opti-Troc, pour la barre latérale de l'embed. */
const EMBED_COLOR = 0xd4af37

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  shop: 'Boutique',
  supplier: 'Fournisseur',
  fournisseur: 'Fournisseur',
}

const PLAN_LABELS: Record<string, string> = {
  early_bird: 'Offre de lancement - 3 euros + 90 j d\'essai, puis 129 euros par an',
  mensuel: 'Mensuel - 14,99 euros par mois',
  annuel: 'Annuel - 129 euros par an',
}

/** Date jj/mm/aaaa, heure de Bruxelles. */
function formatDiscordDate(value: string): string {
  // Notifications internes : toujours en français.
  return formatDate(value, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Brussels' }, 'fr')
}

/** Tronque un texte saisi par un tiers pour un champ d'embed Discord. */
function truncate(value: string, max: number): string {
  const trimmed = value.trim()
  return trimmed.length > max ? `${trimmed.slice(0, max)}...` : trimmed
}

interface NotifyAdminNewUserArgs {
  userId: string
  /** Plan Stripe souscrit (early_bird | mensuel | annuel). */
  plan?: string | null
  /** Titre de l'embed. Par défaut : compte en attente de validation. */
  title?: string
}

const DEFAULT_NEW_USER_TITLE = '🔔 Nouveau compte en attente de validation'

/**
 * Prévient les admins sur Discord d'un paiement : compte à valider (ancien
 * flow) ou nouvel abonné déjà validé (titre passé par l'appelant).
 *
 * Ne lève jamais : une notification ratée ne doit pas faire échouer le
 * traitement du webhook Stripe qui l'a déclenchée.
 */
export async function notifyAdminNewUser({
  userId,
  plan,
  title = DEFAULT_NEW_USER_TITLE,
}: NotifyAdminNewUserArgs): Promise<void> {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL

    if (!webhookUrl) {
      console.error(
        '[notifyAdminNewUser] DISCORD_WEBHOOK_URL non définie - notification ignorée',
        { userId }
      )
      return
    }

    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select(
        'company_name, account_type, contact_name, subscription_plan, early_bird_fee_waived, promo_code_id, trial_ends_at'
      )
      .eq('id', userId)
      .single()

    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId)

    // Code promo utilisé (et son canal), lu seulement s'il y en a un.
    let promo: { code: string; channel: string | null } | null = null
    if (profile?.promo_code_id) {
      const { data: promoRow } = await supabaseAdmin
        .from('promo_codes')
        .select('code, channel')
        .eq('id', profile.promo_code_id)
        .maybeSingle()
      if (promoRow?.code) promo = { code: promoRow.code, channel: promoRow.channel ?? null }
    }

    // Formule : metadata de la session, sinon colonne écrite par le webhook.
    const planKey = plan || profile?.subscription_plan || null

    // Le reste du code écrit et lit 'official' (onboarding/actions.ts,
    // admin/users/[id]/page.tsx). 'company_proof' est
    // accepté en plus pour ne pas casser si le libellé change côté base.
    const { data: documents } = await supabaseAdmin
      .from('user_documents')
      .select('*')
      .eq('user_id', userId)
      .in('document_type', ['official', 'company_proof'])
      .order('created_at', { ascending: false })
      .limit(1)

    // Justificatif privé (bloc 12) : jamais de lien de fichier dans Discord,
    // seulement un renvoi vers la fiche admin.
    const privateDocument = !!documents?.[0]?.cloudinary_public_id
    const documentUrl = privateDocument ? null : documents?.[0]?.document_url

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const adminLink = `${appUrl}/admin/users/${userId}`

    const accountType = profile?.account_type ?? ''
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [
          {
            title,
            url: adminLink,
            color: EMBED_COLOR,
            fields: [
              {
                name: 'Entreprise',
                value: profile?.company_name || '-',
                inline: true,
              },
              {
                name: 'Contact',
                value: profile?.contact_name || '-',
                inline: true,
              },
              {
                name: 'Email',
                value: authUser?.user?.email || '-',
                inline: false,
              },
              {
                name: 'Type de compte',
                value: ACCOUNT_TYPE_LABELS[accountType] || accountType || '-',
                inline: true,
              },
              {
                name: 'Plan souscrit',
                value: planKey ? PLAN_LABELS[planKey] || planKey : '-',
                inline: true,
              },
              // Lignes affichées seulement si la donnée existe.
              ...(profile?.early_bird_fee_waived
                ? [{ name: 'Gratuité', value: '3 euros offerts', inline: true }]
                : []),
              ...(promo
                ? [
                    {
                      name: 'Code promo',
                      value: promo.channel ? `${promo.code} (canal : ${promo.channel})` : promo.code,
                      inline: true,
                    },
                  ]
                : []),
              ...(profile?.trial_ends_at
                ? [
                    {
                      name: "Fin d'essai",
                      value: formatDiscordDate(profile.trial_ends_at),
                      inline: true,
                    },
                  ]
                : []),
              {
                name: 'Document',
                // Lien masqué : supporté dans les champs d'embed Discord.
                value: privateDocument
                  ? `Document privé : [à consulter dans l'admin](${adminLink})`
                  : documentUrl
                    ? `[Voir le document](${documentUrl})`
                    : 'Aucun document uploadé',
                inline: false,
              },
            ],
            footer: { text: 'Opti-Troc' },
          },
        ],
        components: [
          {
            type: 1,
            components: [
              {
                type: 2,
                style: 5, // lien externe
                label: 'Ouvrir dans le panel admin',
                url: adminLink,
              },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      console.error('[notifyAdminNewUser] Discord a refusé la requête', {
        userId,
        status: response.status,
        body: await response.text().catch(() => '<illisible>'),
      })
    }
  } catch (error) {
    console.error('[notifyAdminNewUser] Envoi impossible', {
      userId,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

const COUNTRY_LABELS: Record<string, string> = {
  BE: '🇧🇪 Belgique',
  NL: '🇳🇱 Pays-Bas',
  LU: '🇱🇺 Luxembourg',
  FR: '🇫🇷 France',
  CH: '🇨🇭 Suisse',
}

interface NotifyAdminOnboardingCompletedArgs {
  userId: string
  companyName?: string | null
  country?: string | null
}

/**
 * Prévient les admins qu'un compte a fini l'onboarding : dossier envoyé,
 * statut 'pending', à valider avant tout paiement.
 *
 * Ne lève jamais : une notification ratée ne doit pas faire échouer
 * l'onboarding qui l'a déclenchée.
 */
export async function notifyAdminOnboardingCompleted({
  userId,
  companyName,
  country,
}: NotifyAdminOnboardingCompletedArgs): Promise<void> {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL

    if (!webhookUrl) {
      console.error(
        '[notifyAdminOnboardingCompleted] DISCORD_WEBHOOK_URL non définie - notification ignorée',
        { userId }
      )
      return
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const adminLink = `${appUrl}/admin/users/${userId}`

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [
          {
            title: '📁 Dossier à valider',
            url: adminLink,
            color: EMBED_COLOR,
            fields: [
              {
                name: 'Entreprise',
                value: companyName || '-',
                inline: true,
              },
              {
                name: 'Pays',
                value: country ? COUNTRY_LABELS[country] || country : '-',
                inline: true,
              },
            ],
            footer: { text: 'Opti-Troc' },
          },
        ],
        components: [
          {
            type: 1,
            components: [
              {
                type: 2,
                style: 5, // lien externe
                label: 'Ouvrir dans le panel admin',
                url: adminLink,
              },
            ],
          },
        ],
      }),
    })

    if (!response.ok) {
      console.error('[notifyAdminOnboardingCompleted] Discord a refusé la requête', {
        userId,
        status: response.status,
        body: await response.text().catch(() => '<illisible>'),
      })
    }
  } catch (error) {
    console.error('[notifyAdminOnboardingCompleted] Envoi impossible', {
      userId,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

interface NotifyAdminContactMessageArgs {
  name: string
  email: string
  subject: string
  message: string
  company?: string | null
  /** Expéditeur connecté et abonné (actif ou en essai) : support prioritaire. */
  priority?: boolean
}

const CONTACT_PRIORITY_LABEL = 'Prioritaire : membre abonné'

/**
 * Prévient les admins d'un nouveau message du formulaire de contact.
 *
 * Ne lève jamais : une notification ratée ne doit pas faire échouer
 * l'envoi du formulaire.
 */
export async function notifyAdminContactMessage({
  name,
  email,
  subject,
  message,
  company,
  priority = false,
}: NotifyAdminContactMessageArgs): Promise<void> {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL

    if (!webhookUrl) {
      console.error(
        '[notifyAdminContactMessage] DISCORD_WEBHOOK_URL non définie - notification ignorée'
      )
      return
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
    const adminLink = `${appUrl}/admin/messages`

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Texte saisi par un visiteur : aucune mention (@everyone...) ne doit
        // être interprétée par Discord.
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: priority
              ? `⭐ ${CONTACT_PRIORITY_LABEL} · Nouveau message de contact`
              : '✉️ Nouveau message de contact',
            url: adminLink,
            color: EMBED_COLOR,
            fields: [
              ...(priority ? [{ name: 'Priorité', value: CONTACT_PRIORITY_LABEL, inline: false }] : []),
              { name: 'Nom', value: truncate(name, 256) || '-', inline: true },
              { name: 'Email', value: truncate(email, 256) || '-', inline: true },
              ...(company ? [{ name: 'Entreprise', value: truncate(company, 256), inline: true }] : []),
              { name: 'Sujet', value: truncate(subject, 256) || '-', inline: false },
              { name: 'Message', value: truncate(message, 200) || '-', inline: false },
            ],
            footer: { text: 'Opti-Troc' },
          },
        ],
      }),
    })

    if (!response.ok) {
      console.error('[notifyAdminContactMessage] Discord a refusé la requête', {
        status: response.status,
        body: await response.text().catch(() => '<illisible>'),
      })
    }
  } catch (error) {
    console.error('[notifyAdminContactMessage] Envoi impossible', {
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

interface NotifyAdminConversationReportArgs {
  conversationId: string
  reason: string
  comment: string | null
  reporter: { id: string; company: string | null }
  reported: { id: string; company: string | null } | null
  /** Annonce ou recherche concernée, si connue. */
  about: string | null
}

/**
 * Prévient les admins d'un signalement de conversation (bloc 10), sur le
 * même canal que les messages de contact. Aucune table : Discord est la
 * seule trace. Le membre signalé n'est pas informé.
 *
 * Ne lève jamais : l'action serveur répond au membre quoi qu'il arrive.
 */
export async function notifyAdminConversationReport({
  conversationId,
  reason,
  comment,
  reporter,
  reported,
  about,
}: NotifyAdminConversationReportArgs): Promise<void> {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL

    if (!webhookUrl) {
      console.error(
        '[notifyAdminConversationReport] DISCORD_WEBHOOK_URL non définie - notification ignorée'
      )
      return
    }

    const company = (who: { id: string; company: string | null }) =>
      `${truncate(who.company || 'Sans nom de société', 200)}\nID : ${who.id}`

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        // Commentaire saisi par un membre : aucune mention interprétée.
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: '🚩 Conversation signalée',
            color: EMBED_COLOR,
            fields: [
              { name: 'Motif', value: truncate(reason, 256) || '-', inline: false },
              { name: 'Commentaire', value: comment ? truncate(comment, 1000) : '-', inline: false },
              { name: 'Signalée par', value: company(reporter), inline: true },
              { name: 'Membre signalé', value: reported ? company(reported) : '-', inline: true },
              ...(about ? [{ name: 'Annonce ou recherche', value: truncate(about, 256), inline: false }] : []),
              { name: 'Conversation (ID)', value: conversationId, inline: false },
            ],
            footer: { text: 'Opti-Troc' },
          },
        ],
      }),
    })

    if (!response.ok) {
      console.error('[notifyAdminConversationReport] Discord a refusé la requête', {
        status: response.status,
        body: await response.text().catch(() => '<illisible>'),
      })
    }
  } catch (error) {
    console.error('[notifyAdminConversationReport] Envoi impossible', {
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

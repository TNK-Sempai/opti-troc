import { supabaseAdmin } from '@/lib/supabase/admin'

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
      .select('company_name, account_type, contact_name')
      .eq('id', userId)
      .single()

    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(userId)

    // Le reste du code écrit et lit 'official' (onboarding/actions.ts,
    // register/actions.ts, admin/users/[id]/page.tsx). 'company_proof' est
    // accepté en plus pour ne pas casser si le libellé change côté base.
    const { data: documents } = await supabaseAdmin
      .from('user_documents')
      .select('document_url')
      .eq('user_id', userId)
      .in('document_type', ['official', 'company_proof'])
      .order('created_at', { ascending: false })
      .limit(1)

    const documentUrl = documents?.[0]?.document_url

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
                value: plan ? PLAN_LABELS[plan] || plan : '-',
                inline: true,
              },
              {
                name: 'Document',
                // Lien masqué : supporté dans les champs d'embed Discord.
                value: documentUrl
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

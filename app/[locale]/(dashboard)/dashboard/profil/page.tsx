import type { Metadata } from 'next'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { localeRedirect } from '@/i18n/server'
import { CONTACT_EMAIL, profileCopy as c } from '@/lib/copy/espace'
import { EspaceIcon, initialsOf } from '@/components/espace/EspaceParts'
import { subscriptionView } from '@/components/espace/subscription-view'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import e from '@/components/espace/espace.module.css'
import { ProfileSections, type ProfileSection } from './profile-sections'
import { SubscriptionSection } from './subscription-section'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: `${c.metaTitle}`,
}

const SECTIONS: ProfileSection[] = ['entreprise', 'boutique', 'abonnement', 'securite']

export default async function ProfilPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>
}) {
  const { section } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  // select('*') volontaire : une liste de colonnes explicite fait échouer TOUTE
  // la requête si l'une d'elles est renommée ou supprimée, et PostgREST renvoie
  // alors data: null, soit un formulaire vide sans message d'erreur.
  // Seuls les champs nécessaires sont ensuite transmis au composant client.
  const { data: profile, error } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error || !profile) {
    // console.error et non logError : ce dernier est silencieux en production
    // (lib/logger.ts), or c'est précisément en production qu'il faut voir la cause.
    console.error(
      `[dashboard/profil] Profil introuvable pour userId=${user.id}`,
      error
    )
  }

  // Les admins ne sont pas facturés : pas de section abonnement pour eux.
  const isAdmin = profile?.role === 'admin'
  const initial = SECTIONS.includes(section as ProfileSection) ? (section as ProfileSection) : 'entreprise'

  return (
    <div className={shop.page}>
      <div className={e.wrap}>
        {!profile ? (
          // Sans ligne user_profiles, l'UPDATE de la Server Action ne toucherait
          // aucune ligne et « réussirait » sans rien enregistrer : on n'affiche
          // pas un formulaire vide qui donnerait l'illusion de fonctionner.
          <p className={a.alert} role="alert">
            <EspaceIcon name="alert" small />
            <span>
              {c.missing.before}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={e.inlineLink}>
                {CONTACT_EMAIL}
              </a>{' '}
              {c.missing.after}
            </span>
          </p>
        ) : (
          <>
            <div className={e.profileHead}>
              <span className={e.bigAvatar} aria-hidden="true">
                {profile.profile_photo_url ? (
                  <Image src={profile.profile_photo_url} alt="" fill sizes="64px" />
                ) : (
                  initialsOf(profile.company_name)
                )}
              </span>
              <div className={e.profileTitle}>
                <h1 className={e.h1}>{profile.company_name || c.metaTitle}</h1>
                <span className={e.headMeta}>
                  {profile.status === 'validated' && (
                    <span className={`${shop.badge} ${shop.badgeOk}`}>
                      <EspaceIcon name="shield" small />
                      {c.verified}
                    </span>
                  )}
                  {profile.created_at && <span className={e.hint}>{c.memberSince(profile.created_at)}</span>}
                </span>
              </div>
            </div>

            <ProfileSections
              initial={initial}
              form={{
                profile: {
                  civility: profile.civility,
                  first_name: profile.first_name,
                  last_name: profile.last_name,
                  phone: profile.phone,
                  company_name: profile.company_name,
                  company_number: profile.company_number,
                  shop_address: profile.shop_address,
                  city: profile.city,
                  postal_code: profile.postal_code,
                  country: profile.country,
                  vat_number: profile.vat_number,
                  opening_hours: profile.opening_hours,
                  profile_photo_url: profile.profile_photo_url,
                  shop_photos: profile.shop_photos,
                },
                email: user.email ?? '',
              }}
              subscription={isAdmin ? null : <SubscriptionSection sub={subscriptionView(profile)} />}
            />
          </>
        )}
      </div>
    </div>
  )
}

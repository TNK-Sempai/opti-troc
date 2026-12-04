import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { localeRedirect } from '@/i18n/server'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { newListingGateCopy } from '@/lib/copy/espace'
import { BillingButton } from '@/components/espace/BillingButton'
import { EspaceIcon, type EspaceIconName } from '@/components/espace/EspaceParts'
import shop from '@/components/shop/shop.module.css'
import e from '@/components/espace/espace.module.css'
import { hasActiveSubscription, isPastDue } from '@/lib/subscription'
import { ListingTypePicker } from './listing-type-picker'

/** Encart centré, même mise en page que les pages de statut du compte (bloc 7). */
function GateBox({
  icon,
  title,
  text,
  note,
  children,
}: {
  icon: EspaceIconName
  title: string
  text: string
  note?: string
  children: ReactNode
}) {
  return (
    <div className={shop.page}>
      <main className={e.statusMain}>
        <div className={e.statusBox}>
          <span className={`${e.statusIcon} ${e.statusIconNeutral}`}>
            <EspaceIcon name={icon} />
          </span>
          <h1 className={`${e.h1} ${e.statusTitle}`}>{title}</h1>
          <p className={e.statusText}>{text}</p>
          {note && <p className={e.statusText}>{note}</p>}
          <div className={e.statusActions}>
            {children}
            <Link href={newListingGateCopy.back.href} className={`${shop.btn} ${shop.btnLine} ${shop.btnLg}`}>
              {newListingGateCopy.back.label}
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const { type } = await searchParams
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect('/login')
  }

  // supabaseAdmin (service role) et non le client navigateur : le contrôle
  // d'accès ne doit pas dépendre des policies RLS, comme dans le layout
  // dashboard, le middleware et les pages marketplace.
  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('status, role, subscription_status, city')
    .eq('id', user.id)
    .single()

  const isAdmin = profile?.role === 'admin'
  const isValidated = profile?.status === 'validated'
  // past_due garde l'accès au dashboard mais ne crée plus d'annonce.
  const hasActiveSub = hasActiveSubscription(profile?.subscription_status)
  const paymentPastDue = isPastDue(profile?.subscription_status)

  const canCreate = isAdmin || isValidated
  const subscriptionActive = isAdmin || hasActiveSub

  if (!canCreate) {
    const g = newListingGateCopy.notValidated
    return (
      <GateBox icon="clock" title={g.title} text={g.text} note={g.note}>
        <Link href={g.cta.href} className={`${shop.btn} ${shop.btnGold} ${shop.btnLg}`}>
          {g.cta.label}
        </Link>
      </GateBox>
    )
  }

  if (!subscriptionActive) {
    const g = paymentPastDue ? newListingGateCopy.pastDue : newListingGateCopy.inactive
    return (
      <GateBox icon={paymentPastDue ? 'card' : 'lock'} title={g.title} text={g.text}>
        {paymentPastDue ? (
          <BillingButton variant="gold" label={newListingGateCopy.pastDue.cta} />
        ) : (
          <Link href={newListingGateCopy.inactive.cta.href} className={`${shop.btn} ${shop.btnGold} ${shop.btnLg}`}>
            {newListingGateCopy.inactive.cta.label}
          </Link>
        )}
      </GateBox>
    )
  }

  // ?type=lot (lien « Nouveau lot ») ou une catégorie de produit (bloc 13).
  return <ListingTypePicker initialType={type ?? 'monture'} sellerCity={profile?.city ?? null} />
}

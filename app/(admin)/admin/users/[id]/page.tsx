import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { hasActiveSubscription } from '@/lib/subscription'
import { subscriptionCopy } from '@/lib/copy/espace'
import { countryLabels } from '@/lib/copy/admin'
import { adminCommon, adminLongDate, adminShortDate, dossiersCopy, userStatusLabels, usersCopy } from '@/lib/copy/admin'
import { signupRefLabel } from '@/lib/signup-ref'
import { documentViewUrl } from '@/lib/cloudinary/private-documents'
import { UserActionButtons } from '@/components/admin/user-action-buttons'
import { AdminAvatar } from '@/components/admin/AdminParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

const PLAN_LABELS = subscriptionCopy.plans as Record<string, string>
const d = usersCopy.detail

interface PageProps {
  params: Promise<{ id: string }>
}

function Value({ value, mono = false }: { value: string | null | undefined; mono?: boolean }) {
  return value ? <dd className={mono ? a.mono : undefined}>{value}</dd> : <dd className={a.muted}>{adminCommon.notProvided}</dd>
}

export default async function AdminUserDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user: currentUser } } = await supabase.auth.getUser()
  if (!currentUser) redirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('role')
    .eq('id', currentUser.id)
    .single()

  if (profile?.role !== 'admin') redirect('/dashboard')

  const { data: userProfile } = await supabaseAdmin
    .from('user_profiles')
    .select('*')
    .eq('id', id)
    .single()

  if (!userProfile) notFound()

  // L'email et les noms peuvent être absents si l'utilisateur s'est inscrit via l'ancien formulaire.
  // On complète depuis auth.users dans ce cas.
  const [{ data: authUserData }, { data: userDocuments }] = await Promise.all([
    supabaseAdmin.auth.admin.getUserById(id),
    supabaseAdmin
      .from('user_documents')
      .select('*')
      .eq('user_id', id)
      .order('created_at', { ascending: false }),
  ])

  const authEmail = authUserData?.user?.email ?? ''
  const displayEmail = userProfile.email || authEmail
  const displayFirstName = userProfile.first_name || userProfile.contact_name?.split(' ')[0] || ''
  const displayLastName = userProfile.last_name || userProfile.contact_name?.split(' ').slice(1).join(' ') || ''
  const officialDoc = userDocuments?.find((doc) => doc.document_type === 'official')
  // Lien de lecture généré à chaque affichage : signé, valable 10 minutes.
  const docView = officialDoc ? documentViewUrl(officialDoc) : null
  const docIsPdf = !!docView?.isPdf
  const source = signupRefLabel(userProfile.signup_ref)

  // Nouveau parcours : un compte validé n'a accès qu'une fois abonné. Sans
  // abonnement en règle (past_due compris comme en règle), il est affiché
  // comme en attente de paiement plutôt que simplement "Validé".
  const isValidatedUnpaid =
    userProfile.status === 'validated' &&
    userProfile.role !== 'admin' &&
    !hasActiveSubscription(userProfile.subscription_status, { allowPastDue: true })
  const statusLabel = isValidatedUnpaid
    ? usersCopy.validatedUnpaid
    : userStatusLabels[userProfile.status] ?? userStatusLabels.incomplete
  const tone =
    userProfile.status === 'validated' && !isValidatedUnpaid
      ? shop.badgeOk
      : userProfile.status === 'pending' || isValidatedUnpaid
        ? shop.badgeGold
        : userProfile.status === 'rejected' || userProfile.status === 'suspended'
          ? a.badgeDanger
          : ''

  const fullName = `${displayFirstName} ${displayLastName}`.trim()
  const title = userProfile.company_name || fullName || adminCommon.notProvided
  const address = [userProfile.shop_address ?? userProfile.address, [userProfile.postal_code, userProfile.city].filter(Boolean).join(' ')]
    .filter(Boolean)
    .join(', ')

  return (
    <div className={a.wrap}>
      <Link href="/admin/users" className={shop.back}>
        <svg viewBox="0 0 24 24" className={`${shop.icon} ${shop.iconS}`} aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
        {adminCommon.back}
      </Link>

      <div className={a.detailTop}>
        <span className={a.person}>
          <AdminAvatar name={title} seed={userProfile.id} large />
          <span className={a.detailTitle}>
            <h1>{title}</h1>
            <span className={shop.hint}>{fullName ? `${fullName} · ${d.subtitle}` : d.subtitle}</span>
          </span>
        </span>
        <span className={`${shop.badge} ${tone}`}>{statusLabel}</span>
      </div>

      <div className={a.split}>
        <div className={a.stack}>
          <section className={`${shop.panel} ${a.card}`} aria-labelledby="perso">
            <h2 id="perso" className={a.eyebrow}>
              {d.personal}
            </h2>
            <dl className={a.kv}>
              <div>
                <dt>{d.firstName}</dt>
                <Value value={displayFirstName} />
              </div>
              <div>
                <dt>{d.lastName}</dt>
                <Value value={displayLastName} />
              </div>
              <div>
                <dt>{d.email}</dt>
                <Value value={displayEmail} />
              </div>
              {userProfile.phone && (
                <div>
                  <dt>{d.phone}</dt>
                  <Value value={userProfile.phone} />
                </div>
              )}
            </dl>
          </section>

          <section className={`${shop.panel} ${a.card}`} aria-labelledby="entreprise">
            <h2 id="entreprise" className={a.eyebrow}>
              {d.company}
            </h2>
            <dl className={a.kv}>
              <div>
                <dt>{d.companyName}</dt>
                <Value value={userProfile.company_name} />
              </div>
              <div>
                <dt>{d.companyNumber}</dt>
                <Value value={userProfile.company_number} mono />
              </div>
              <div>
                <dt>{d.vat}</dt>
                <Value value={userProfile.vat_number} mono />
              </div>
              <div>
                <dt>{d.address}</dt>
                <Value value={address} />
              </div>
              <div>
                <dt>{d.country}</dt>
                <Value value={userProfile.country ? countryLabels[userProfile.country] ?? userProfile.country : null} />
              </div>
            </dl>
          </section>

          {officialDoc && docView && (
            <section className={`${shop.panel} ${a.card}`} aria-labelledby="document">
              <h2 id="document" className={a.eyebrow}>
                {d.document}
              </h2>
              {docIsPdf ? (
                <a
                  href={docView.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
                >
                  {d.openPdf}
                </a>
              ) : (
                <a href={docView.url} target="_blank" rel="noopener noreferrer" className={a.docThumb}>
                  {/* <img> et non next/image : le lien signé expire et ne doit pas être mis en cache. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={docView.url} alt={d.documentAlt} className={a.docImg} />
                </a>
              )}
              <span className={shop.hint}>{d.deposited(adminShortDate(officialDoc.created_at))}</span>
              {docView.legacyPublic && <span className={shop.hint}>{dossiersCopy.legacyPublic}</span>}
            </section>
          )}

          {userProfile.status === 'pending' && (
            <section className={`${shop.panel} ${a.card}`} aria-labelledby="validation">
              <h2 id="validation" className={a.eyebrow}>
                {d.validation}
              </h2>
              <p className={shop.hint}>{d.validationHint}</p>
              <UserActionButtons userId={userProfile.id} status={userProfile.status} />
            </section>
          )}
        </div>

        <div className={a.stack}>
          <section className={`${shop.panel} ${a.card}`} aria-labelledby="infos">
            <h2 id="infos" className={a.eyebrow}>
              {d.info}
            </h2>
            <dl className={`${a.kv} ${a.kvOne}`}>
              {source && (
                <div>
                  <dt>{d.source}</dt>
                  <dd>{source}</dd>
                </div>
              )}
              <div>
                <dt>{d.registered}</dt>
                <Value value={userProfile.created_at ? adminLongDate(userProfile.created_at) : null} />
              </div>
              {userProfile.subscription_plan && (
                <div>
                  <dt>{d.plan}</dt>
                  <Value value={PLAN_LABELS[userProfile.subscription_plan] ?? userProfile.subscription_plan} />
                </div>
              )}
              {userProfile.early_bird_used_at && (
                <div>
                  <dt>{d.launchUsed}</dt>
                  <Value value={adminLongDate(userProfile.early_bird_used_at)} />
                </div>
              )}
              {userProfile.trial_ends_at && (
                <div>
                  <dt>{d.trialEnd}</dt>
                  <Value value={adminLongDate(userProfile.trial_ends_at)} />
                </div>
              )}
            </dl>
            {(userProfile.early_bird_fee_waived || userProfile.role === 'admin') && (
              <div className={shop.badges}>
                {userProfile.early_bird_fee_waived && <span className={`${shop.badge} ${shop.badgeGold}`}>{d.feeWaived}</span>}
                {userProfile.role === 'admin' && <span className={shop.badge}>{d.adminRole}</span>}
              </div>
            )}
          </section>

          {/* Les comptes en attente ont déjà leurs boutons dans "Actions de
              validation" : on n'affiche pas une seconde fois les mêmes. */}
          {userProfile.status !== 'pending' && (
            <section className={`${shop.panel} ${a.card}`} aria-labelledby="actions">
              <h2 id="actions" className={a.eyebrow}>
                {d.actions}
              </h2>
              {isValidatedUnpaid && <p className={shop.hint}>{d.unpaidHint}</p>}
              <UserActionButtons userId={userProfile.id} status={userProfile.status} />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

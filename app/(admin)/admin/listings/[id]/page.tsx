import Image from 'next/image'
import Link from 'next/link'
import { redirect, notFound } from 'next/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { euros } from '@/lib/copy/home'
import { listingStateLabels } from '@/lib/copy/listing'
import { itemState, offerCategoryLabel } from '@/lib/product-categories'
import { adminCommon, listingsCopy } from '@/lib/copy/admin'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { ListingActions } from '@/components/admin/listing-actions'
import { listingStatusBadge } from '@/components/admin/AdminParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/admin/admin.module.css'

export const dynamic = 'force-dynamic'

const d = listingsCopy.detail

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function AdminListingDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabaseAdmin
    .from('user_profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/dashboard')

  const { data: listing } = await supabaseAdmin
    .from('listings')
    .select(`
      *,
      unit_listings(*),
      lot_listings(*),
      item_listings(*),
      listing_photos(*),
      user_profiles(company_name, first_name, last_name, city)
    `)
    .eq('id', id)
    .single()

  if (!listing) notFound()

  const isUnit = listing.listing_type === 'unit'
  const isItem = listing.listing_type === 'item'
  const rawDetails = isUnit ? listing.unit_listings : isItem ? listing.item_listings : listing.lot_listings
  const details = Array.isArray(rawDetails) ? rawDetails[0] : rawDetails
  const photos: { photo_url: string; is_primary: boolean | null }[] = listing.listing_photos || []
  const primaryPhoto = photos.find((p) => p.is_primary) ?? photos[0]
  const seller = listing.user_profiles
  // eslint-disable-next-line react-hooks/purity
  const daysOnline = Math.floor((Date.now() - new Date(listing.created_at).getTime()) / (1000 * 60 * 60 * 24))
  const title = isItem && details
    ? details.title
    : isUnit && details
      ? `${details.brand} ${details.model}`.trim()
      : listingsCopy.lot
  const badge = listingStatusBadge(listing.status)

  return (
    <div className={a.wrap}>
      <Link href="/admin/listings" className={shop.back}>
        <svg viewBox="0 0 24 24" className={`${shop.icon} ${shop.iconS}`} aria-hidden="true">
          <path d="m15 6-6 6 6 6" />
        </svg>
        {adminCommon.back}
      </Link>

      <div className={a.detailTop}>
        <span className={a.detailTitle}>
          <h1>{title}</h1>
          <span className={shop.hint}>{d.subtitle}</span>
        </span>
        <span className={`${shop.badge} ${badge.tone}`}>{badge.label}</span>
      </div>

      <section className={`${shop.panel} ${a.card}`} aria-labelledby="moderation">
        <h2 id="moderation" className={a.eyebrow}>
          {d.adminActions}
        </h2>
        <div className={a.actionsRow}>
          <Link href={`/listing/${listing.id}`} target="_blank" className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
            {listingsCopy.actions.publicView}
          </Link>
          <ListingActions listingId={listing.id} currentStatus={listing.status} />
        </div>
      </section>

      <div className={`${a.split} ${a.gapTop}`}>
        <section className={`${shop.panel} ${a.card}`} aria-labelledby="details">
          <h2 id="details" className={a.eyebrow}>
            {d.details}
          </h2>
          <div className={a.photo}>
            {primaryPhoto ? (
              <Image src={primaryPhoto.photo_url} alt={d.photoAlt} fill sizes="(max-width: 1100px) 90vw, 60vw" />
            ) : (
              <FrameDrawing />
            )}
          </div>
          {isItem && details ? (
            <dl className={a.kv}>
              <div>
                <dt>{d.brandModel}</dt>
                <dd>{[offerCategoryLabel(details.category), details.brand, details.model].filter(Boolean).join(' · ')}</dd>
              </div>
              <div>
                <dt>{d.price}</dt>
                <dd>{euros(Number(details.price))}</dd>
              </div>
              <div>
                <dt>{d.state}</dt>
                <dd>{itemState(details.category, details.condition)?.label ?? details.condition}</dd>
              </div>
              <div>
                <dt>{d.description}</dt>
                <dd>{details.description}</dd>
              </div>
            </dl>
          ) : isUnit && details ? (
            <dl className={a.kv}>
              <div>
                <dt>{d.brandModel}</dt>
                <dd>
                  {details.brand} {details.model}
                </dd>
              </div>
              {details.reference && (
                <div>
                  <dt>{d.reference}</dt>
                  <dd className={a.mono}>{details.reference}</dd>
                </div>
              )}
              <div>
                <dt>{d.price}</dt>
                <dd>{euros(Number(details.price))}</dd>
              </div>
              <div>
                <dt>{d.state}</dt>
                <dd>{listingStateLabels[details.state] ?? details.state}</dd>
              </div>
            </dl>
          ) : details ? (
            <dl className={`${a.kv} ${a.kvOne}`}>
              <div>
                <dt>{d.description}</dt>
                <dd>{details.description}</dd>
              </div>
              <div>
                <dt>{d.totalPrice}</dt>
                <dd>{euros(Number(details.total_price))}</dd>
              </div>
            </dl>
          ) : null}
        </section>

        <div className={a.stack}>
          <section className={`${shop.panel} ${a.card}`} aria-labelledby="stats">
            <h2 id="stats" className={a.eyebrow}>
              {d.stats}
            </h2>
            <dl className={`${a.kv} ${a.kvOne}`}>
              <div>
                <dt>{d.views}</dt>
                <dd>{listing.views_count || 0}</dd>
              </div>
              <div>
                <dt>{d.online}</dt>
                <dd>{d.days(daysOnline)}</dd>
              </div>
            </dl>
          </section>

          <section className={`${shop.panel} ${a.card}`} aria-labelledby="vendeur">
            <h2 id="vendeur" className={a.eyebrow}>
              {d.seller}
            </h2>
            <dl className={`${a.kv} ${a.kvOne}`}>
              <div>
                <dt>{d.company}</dt>
                <dd>{seller?.company_name || adminCommon.notProvided}</dd>
              </div>
              <div>
                <dt>{d.contact}</dt>
                <dd>{[seller?.first_name, seller?.last_name].filter(Boolean).join(' ') || adminCommon.notProvided}</dd>
              </div>
              <div>
                <dt>{d.city}</dt>
                <dd>{seller?.city || adminCommon.notProvided}</dd>
              </div>
            </dl>
            <Link href={`/admin/users/${listing.user_id}`} className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}>
              {d.profile}
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}

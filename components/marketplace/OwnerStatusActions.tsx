'use client'

import { Link } from '@/i18n/navigation'
import { listingCopy } from '@/lib/copy/listing'
import {
  LISTING_STATUS_ACTIONS,
  availableStatusActions,
  listingStatusLabel,
  statusActionMessages,
} from '@/lib/copy/listing-statuses'
import { useStatusAction } from '@/components/espace/useStatusAction'
import s from '@/components/shop/shop.module.css'

/** Sur la fiche publique, quand le vendeur regarde sa propre annonce. */
export function OwnerStatusActions({
  listingId,
  status,
  soldAt,
}: {
  listingId: string
  status: string
  soldAt: string | null
}) {
  const { run, pending, error } = useStatusAction(listingId)
  const actions = availableStatusActions(status, soldAt)

  return (
    <div className={`${s.panel} ${s.ownerPanel}`}>
      <span className={s.ownerHead}>
        <b>{listingCopy.owner.title}</b>
        <span className={s.hint}>{listingCopy.owner.status(listingStatusLabel(status))}</span>
      </span>
      {actions.length > 0 && (
        <div className={s.ownerActions} role="group" aria-label={statusActionMessages.menuLabel}>
          {actions.map((action) => (
            <button
              key={action}
              type="button"
              className={`${s.btn} ${s.btnSm} ${action === 'sell' ? s.btnGold : s.btnLine}`}
              onClick={() => run(action)}
              disabled={pending}
              aria-busy={pending}
            >
              {LISTING_STATUS_ACTIONS[action].label}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p className={s.ownerError} role="alert">
          {error}
        </p>
      )}
      <Link href={listingCopy.owner.manage.href} className={s.link}>
        {listingCopy.owner.manage.label}
      </Link>
    </div>
  )
}

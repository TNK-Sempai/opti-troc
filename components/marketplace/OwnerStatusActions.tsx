'use client'

import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { useLabels } from '@/lib/i18n/labels'
import { availableStatusActions } from '@/lib/copy/listing-statuses'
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
  const { listingCopy } = useCopy('listing')
  const { LISTING_STATUS_ACTIONS, statusActionMessages } = useCopy('listing-statuses')
  const { statusLabel } = useLabels()
  const t = useTranslations('listing')

  return (
    <div className={`${s.panel} ${s.ownerPanel}`}>
      <span className={s.ownerHead}>
        <b>{listingCopy.owner.title}</b>
        <span className={s.hint}>{t('listingCopy.owner.status', { label: statusLabel(status) })}</span>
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

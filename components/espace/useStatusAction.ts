'use client'

import { useState, useTransition } from 'react'
import { useRouter } from '@/i18n/navigation'
import { changeListingStatus } from '@/app/[locale]/(dashboard)/dashboard/listings/status-actions'
import {
  LISTING_STATUS_ACTIONS,
  statusActionMessages,
  type ListingStatusAction,
} from '@/lib/copy/listing-statuses'

/**
 * Changement de statut par le vendeur : confirmation si besoin, appel serveur,
 * rafraîchissement. `onDone` sert aux écrans chargés côté client (messagerie).
 */
export function useStatusAction(listingId: string, onDone?: () => void) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function run(action: ListingStatusAction) {
    const { confirm: question } = LISTING_STATUS_ACTIONS[action]
    if (question && !window.confirm(question)) return
    setError(null)
    startTransition(async () => {
      try {
        const result = await changeListingStatus(listingId, action)
        if (!result.success) setError(result.error)
        else {
          router.refresh()
          onDone?.()
        }
      } catch {
        setError(statusActionMessages.error)
      }
    })
  }

  return { run, pending, error }
}

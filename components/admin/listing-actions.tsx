'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { banListing, deleteListing, reactivateListing, suspendListing } from '@/app/(admin)/admin/listings/[id]/actions'
import { adminCommon, listingsCopy } from '@/lib/copy/admin'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

const t = listingsCopy.actions
const q = listingsCopy.prompts

/** Modération existante d'une annonce : mêmes appels serveur et confirmations qu'avant. */
function useListingModeration(listingId: string) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  async function run(call: () => Promise<{ success: boolean; error?: string }>, after: () => void) {
    setIsLoading(true)
    const result = await call()
    if (result.success) after()
    else alert(adminCommon.error(result.error ?? ''))
    setIsLoading(false)
  }

  return {
    isLoading,
    suspend() {
      if (!confirm(q.suspend)) return
      run(() => suspendListing(listingId), () => router.refresh())
    },
    reactivate() {
      if (!confirm(q.reactivate)) return
      run(() => reactivateListing(listingId), () => router.refresh())
    },
    ban() {
      const reason = prompt(q.banReason)
      if (!reason || reason.trim() === '') {
        alert(q.banReasonRequired)
        return
      }
      if (!confirm(q.banConfirm(reason))) return
      run(
        () => banListing(listingId, reason),
        () => {
          alert(q.banned)
          router.refresh()
        }
      )
    },
    remove() {
      if (!confirm(q.remove)) return
      run(() => deleteListing(listingId), () => router.push('/admin/listings'))
    },
  }
}

const btn = (danger = false) => `${shop.btn} ${shop.btnSm} ${danger ? a.btnDanger : shop.btnLine}`

/** Fiche admin d'une annonce : toutes les actions existantes. */
export function ListingActions({ listingId, currentStatus }: { listingId: string; currentStatus: string }) {
  const m = useListingModeration(listingId)
  return (
    <>
      {currentStatus === 'active' && (
        <button type="button" onClick={m.suspend} disabled={m.isLoading} className={btn()}>
          {t.suspend}
        </button>
      )}
      {(currentStatus === 'suspended' || currentStatus === 'paused') && (
        <button type="button" onClick={m.reactivate} disabled={m.isLoading} className={btn()}>
          {t.reactivate}
        </button>
      )}
      {currentStatus !== 'banned' && (
        <button type="button" onClick={m.ban} disabled={m.isLoading} className={btn(true)}>
          {t.ban}
        </button>
      )}
      <button type="button" onClick={m.remove} disabled={m.isLoading} className={btn(true)}>
        {t.remove}
      </button>
    </>
  )
}

/** Ligne de la liste : suspendre une annonce en ligne, réactiver une annonce suspendue. */
export function ListingRowAction({ listingId, currentStatus }: { listingId: string; currentStatus: string }) {
  const m = useListingModeration(listingId)
  if (currentStatus === 'active') {
    return (
      <button type="button" onClick={m.suspend} disabled={m.isLoading} className={btn()}>
        {t.suspend}
      </button>
    )
  }
  if (currentStatus === 'suspended') {
    return (
      <button type="button" onClick={m.reactivate} disabled={m.isLoading} className={btn()}>
        {t.reactivate}
      </button>
    )
  }
  return null
}

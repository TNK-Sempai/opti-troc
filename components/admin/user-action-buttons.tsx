'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  archiveUser,
  deleteArchivedUser,
  forceDeleteUser,
  reactivateUser,
  rejectUser,
  suspendUser,
  validateUser,
} from '@/app/actions/users'
import { adminCommon, usersCopy } from '@/lib/copy/admin'
import shop from '@/components/shop/shop.module.css'
import a from './admin.module.css'

const t = usersCopy.actions
const q = usersCopy.prompts

type Result = { success: boolean; error?: string }

/** Actions existantes sur un compte : mêmes appels serveur et mêmes confirmations qu'avant. */
function useUserActions(userId: string) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  async function run(call: () => Promise<Result>, after: () => void = () => router.refresh()) {
    setIsLoading(true)
    const result = await call()
    if (result.success) after()
    else alert(adminCommon.error(result.error ?? ''))
    setIsLoading(false)
  }

  return {
    isLoading,
    validate() {
      if (!confirm(q.validate)) return
      run(() => validateUser(userId))
    },
    reject() {
      // prompt() : son OK/Annuler vaut confirmation, le motif part dans l'email.
      const reason = prompt(q.reject)
      if (reason === null) return
      run(() => rejectUser(userId, reason.trim()))
    },
    suspend() {
      const reason = prompt(q.suspend)
      if (reason === null) return
      run(() => suspendUser(userId, reason.trim()))
    },
    reactivate() {
      if (!confirm(q.reactivate)) return
      run(() => reactivateUser(userId))
    },
    archive() {
      const reason = prompt(q.archiveReason)
      if (reason === null) return
      if (!confirm(q.archive)) return
      run(() => archiveUser(userId, reason || undefined))
    },
    removeArchived() {
      if (!confirm(q.removeArchived)) return
      run(
        () => deleteArchivedUser(userId),
        () => {
          alert(q.removed)
          router.push('/admin/users')
        }
      )
    },
    forceRemove() {
      if (!confirm(q.forceRemove)) return
      run(
        () => forceDeleteUser(userId),
        () => {
          alert(q.removed)
          router.push('/admin/users')
        }
      )
    },
  }
}

const btn = (kind: 'line' | 'gold' | 'danger', block = false) =>
  `${shop.btn} ${shop.btnSm} ${kind === 'gold' ? shop.btnGold : kind === 'danger' ? a.btnDanger : shop.btnLine} ${block ? shop.btnBlock : ''}`

/** Fiche utilisateur : toutes les actions existantes selon le statut. */
export function UserActionButtons({ userId, status }: { userId: string; status: string }) {
  const u = useUserActions(userId)
  const busy = u.isLoading

  if (status === 'pending') {
    return (
      <div className={a.actionsRow}>
        <button type="button" onClick={u.validate} disabled={busy} className={btn('gold')}>
          {t.validate}
        </button>
        <button type="button" onClick={u.reject} disabled={busy} className={btn('danger')}>
          {t.reject}
        </button>
        <button type="button" onClick={u.forceRemove} disabled={busy} className={btn('danger')}>
          {t.remove}
        </button>
      </div>
    )
  }

  // awaiting_payment (ancien parcours), incomplet ou rejeté : seule la suppression.
  if (status === 'incomplete' || status === 'awaiting_payment' || status === 'rejected') {
    return (
      <button type="button" onClick={u.forceRemove} disabled={busy} className={btn('danger')}>
        {t.remove}
      </button>
    )
  }

  if (status === 'validated') {
    return (
      <div className={a.actionsCol}>
        <button type="button" onClick={u.suspend} disabled={busy} className={btn('line', true)}>
          {t.suspend}
        </button>
        <button type="button" onClick={u.archive} disabled={busy} className={btn('line', true)}>
          {t.archive}
        </button>
      </div>
    )
  }

  if (status === 'suspended') {
    return (
      <div className={a.actionsCol}>
        <button type="button" onClick={u.reactivate} disabled={busy} className={btn('line', true)}>
          {t.reactivate}
        </button>
        <button type="button" onClick={u.archive} disabled={busy} className={btn('line', true)}>
          {t.archive}
        </button>
      </div>
    )
  }

  if (status === 'archived') {
    return (
      <button type="button" onClick={u.removeArchived} disabled={busy} className={btn('danger', true)}>
        {t.removeForever}
      </button>
    )
  }

  return null
}

/** Ligne de la liste : action principale (examiner, suspendre, réactiver), sinon Voir. */
export function UserPrimaryAction({ userId, status }: { userId: string; status: string }) {
  const u = useUserActions(userId)
  if (status === 'pending') {
    return (
      <Link href={`/admin?dossier=${userId}`} className={btn('line')}>
        {usersCopy.examine}
      </Link>
    )
  }
  if (status === 'validated') {
    return (
      <button type="button" onClick={u.suspend} disabled={u.isLoading} className={btn('line')}>
        {t.suspend}
      </button>
    )
  }
  if (status === 'suspended') {
    return (
      <button type="button" onClick={u.reactivate} disabled={u.isLoading} className={btn('line')}>
        {t.reactivate}
      </button>
    )
  }
  return (
    <Link href={`/admin/users/${userId}`} className={btn('line')}>
      {adminCommon.view}
    </Link>
  )
}

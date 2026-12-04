'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { wantedDashboardCopy as c } from '@/lib/copy/wanted'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import { WantedFields, type WantedDefaults } from './WantedFields'
import { readWantedForm } from './wanted-fields'
import s from '@/components/shop/shop.module.css'
import w from './wanted.module.css'

interface MyWantedItemProps {
  item: WantedDefaults & { id: string; status: string | null }
  title: string
  spec: string
  matchCount: number
  defaultOpen?: boolean
  /** Correspondances rendues côté serveur. */
  children: ReactNode
}

/**
 * Une recherche du membre, dépliable. Les actions gardent la logique
 * d’avant (ancien menu d’actions des recherches) : modification,
 * suspension ou réactivation, suppression, côté client avec la session.
 */
export function MyWantedItem({ item, title, spec, matchCount, defaultOpen = false, children }: MyWantedItemProps) {
  const router = useRouter()
  const [open, setOpen] = useState(defaultOpen)
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bodyId = `recherche-${item.id}`

  const isActive = item.status === 'active'
  const isCancelled = item.status === 'cancelled'

  async function handleToggleStatus() {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const newStatus = isActive ? 'cancelled' : 'active'
    const { error: updateError } = await supabase.from('wanted_items').update({ status: newStatus }).eq('id', item.id)
    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }
    setLoading(false)
    router.refresh()
  }

  async function handleDelete() {
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { error: deleteError } = await supabase.from('wanted_items').delete().eq('id', item.id)
    if (deleteError) {
      setError(deleteError.message)
      setLoading(false)
      return
    }
    setLoading(false)
    setDeleteOpen(false)
    router.refresh()
  }

  async function handleEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const parsed = readWantedForm(new FormData(e.currentTarget))
    if (!parsed.ok) {
      setError(parsed.error)
      setLoading(false)
      return
    }
    const supabase = createClient()
    const { error: updateError } = await supabase.from('wanted_items').update(parsed.values).eq('id', item.id)
    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }
    setLoading(false)
    setEditOpen(false)
    router.refresh()
  }

  const statusLabel = item.status && item.status !== 'active' ? c.status[item.status] : null

  return (
    <article className={`${s.panel} ${w.mineItem}`}>
      <button
        type="button"
        className={w.toggle}
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={w.toggleMain}>
          <span className={w.toggleTitle}>{title}</span>
          <span className={s.cardSpec}>{spec}</span>
        </span>
        {statusLabel && <span className={s.badge}>{statusLabel}</span>}
        <span className={`${s.badge} ${matchCount > 0 ? w.badgeGold : ''}`}>{c.matches(matchCount)}</span>
        <PathIcon d={ICONS.chevronDown} />
      </button>

      <div id={bodyId} className={w.panelBody} hidden={!open}>
        {matchCount > 0 ? children : <p className={`${s.hint} ${w.noMatch}`}>{c.noMatch}</p>}
        {error && !editOpen && !deleteOpen && (
          <p className={w.error} role="alert">
            {error}
          </p>
        )}
        <div className={w.actions}>
          <button type="button" className={`${s.btn} ${s.btnLine} ${w.btnSm}`} onClick={() => setEditOpen(true)}>
            {c.actions.edit}
          </button>
          {(isActive || isCancelled) && (
            <button
              type="button"
              className={`${s.btn} ${s.btnLine} ${w.btnSm}`}
              onClick={handleToggleStatus}
              disabled={loading}
            >
              {isActive ? c.actions.suspend : c.actions.resume}
            </button>
          )}
          <button type="button" className={`${s.btn} ${w.btnSm} ${w.danger}`} onClick={() => setDeleteOpen(true)}>
            {c.actions.delete}
          </button>
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className={`${s.page} max-h-[90vh] overflow-y-auto`}>
          <DialogHeader>
            <DialogTitle>{c.editTitle}</DialogTitle>
            <DialogDescription>{c.editDescription}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEdit} className={w.dialogForm}>
            <WantedFields idPrefix={`edit-${item.id}`} defaults={item} />
            {error && (
              <p className={w.error} role="alert">
                {error}
              </p>
            )}
            <DialogFooter>
              <button type="button" className={`${s.btn} ${s.btnLine}`} onClick={() => setEditOpen(false)} disabled={loading}>
                {c.cancel}
              </button>
              <button type="submit" className={`${s.btn} ${s.btnGold}`} disabled={loading}>
                {loading ? c.saving : c.save}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className={s.page}>
          <DialogHeader>
            <DialogTitle>{c.deleteTitle}</DialogTitle>
            <DialogDescription>{c.deleteDescription}</DialogDescription>
          </DialogHeader>
          {error && (
            <p className={w.error} role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <button type="button" className={`${s.btn} ${s.btnLine}`} onClick={() => setDeleteOpen(false)} disabled={loading}>
              {c.cancel}
            </button>
            <button type="button" className={`${s.btn} ${w.danger}`} onClick={handleDelete} disabled={loading}>
              {loading ? c.deleting : c.actions.delete}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  )
}

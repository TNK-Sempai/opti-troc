'use client'

import { useRef } from 'react'
import { Link } from '@/i18n/navigation'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteListing } from '@/app/[locale]/(dashboard)/dashboard/listings/[id]/actions'
import { espaceCommon } from '@/lib/copy/espace'
import {
  DRAFT_STATUS,
  LISTING_STATUS_ACTIONS,
  RESUME_DRAFT,
  availableStatusActions,
} from '@/lib/copy/listing-statuses'
import { EspaceIcon } from './EspaceParts'
import { useStatusAction } from './useStatusAction'
import e from './espace.module.css'

const { actions } = espaceCommon

interface ListingActionsProps {
  id: string
  title: string
  status: string
  soldAt: string | null
  showEdit?: boolean
}

/**
 * Actions sur une annonce : voir, modifier, changement de statut (selon le
 * statut actuel, voir lib/copy/listing-statuses.ts) et suppression (même
 * action serveur et même confirmation qu'avant).
 */
export function ListingActions({ id, title, status, soldAt, showEdit = false }: ListingActionsProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const { run, pending, error } = useStatusAction(id)
  const statusActions = availableStatusActions(status, soldAt)

  return (
    <span className={e.rowActions}>
      {showEdit && (
        <Link href={`/dashboard/listings/${id}/edit`} className={`${e.iconBtn} ${e.mHide}`} aria-label={`${actions.edit} ${title}`}>
          <EspaceIcon name="edit" small />
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={e.iconBtn} aria-label={actions.menu(title)} disabled={pending} aria-busy={pending}>
            <EspaceIcon name="more" small />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {status === DRAFT_STATUS && (
            <DropdownMenuItem asChild>
              <Link href={RESUME_DRAFT.href(id)} className="cursor-pointer min-h-11 font-semibold">
                {RESUME_DRAFT.label}
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/listings/${id}`} className="cursor-pointer min-h-11">
              {actions.view}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/listings/${id}/edit`} className="cursor-pointer min-h-11">
              {actions.edit}
            </Link>
          </DropdownMenuItem>
          {statusActions.length > 0 && <DropdownMenuSeparator />}
          {statusActions.map((action) => (
            <DropdownMenuItem key={action} className="cursor-pointer min-h-11" onSelect={() => run(action)}>
              {LISTING_STATUS_ACTIONS[action].label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer min-h-11 text-[#8a3b2e] focus:text-[#8a3b2e]"
            onSelect={() => {
              if (confirm(actions.confirmRemove)) formRef.current?.requestSubmit()
            }}
          >
            {actions.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <form ref={formRef} action={deleteListing} hidden>
        <input type="hidden" name="listingId" value={id} />
      </form>
      {error && (
        <span className={e.actionError} role="alert">
          {error}
        </span>
      )}
    </span>
  )
}

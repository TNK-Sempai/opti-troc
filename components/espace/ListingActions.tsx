'use client'

import { useRef } from 'react'
import Link from 'next/link'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteListing } from '@/app/(dashboard)/dashboard/listings/[id]/actions'
import { espaceCommon } from '@/lib/copy/espace'
import { EspaceIcon } from './EspaceParts'
import e from './espace.module.css'

const { actions } = espaceCommon

/**
 * Actions existantes sur une annonce : voir, modifier, supprimer (même
 * action serveur et même confirmation qu'avant). La pause et la
 * réactivation n'existent pas encore côté membre.
 */
export function ListingActions({ id, title, showEdit = false }: { id: string; title: string; showEdit?: boolean }) {
  const formRef = useRef<HTMLFormElement>(null)

  return (
    <span className={e.rowActions}>
      {showEdit && (
        <Link href={`/dashboard/listings/${id}/edit`} className={`${e.iconBtn} ${e.mHide}`} aria-label={`${actions.edit} ${title}`}>
          <EspaceIcon name="edit" small />
        </Link>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={e.iconBtn} aria-label={actions.menu(title)}>
            <EspaceIcon name="more" small />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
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
    </span>
  )
}

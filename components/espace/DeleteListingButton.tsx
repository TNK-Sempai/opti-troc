'use client'

import { deleteListing } from '@/app/[locale]/(dashboard)/dashboard/listings/[id]/actions'
import { espaceCommon } from '@/lib/copy/espace'
import { EspaceIcon } from './EspaceParts'

/**
 * Suppression d'une annonce : même action serveur et même confirmation que le
 * menu de Mes annonces. deleteListing redirige vers /dashboard/listings.
 */
export function DeleteListingButton({ listingId, className }: { listingId: string; className?: string }) {
  return (
    <form
      action={deleteListing}
      onSubmit={(e) => {
        if (!window.confirm(espaceCommon.actions.confirmRemove)) e.preventDefault()
      }}
    >
      <input type="hidden" name="listingId" value={listingId} />
      <button type="submit" className={className}>
        <EspaceIcon name="trash" small />
        {espaceCommon.actions.remove}
      </button>
    </form>
  )
}

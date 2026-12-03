'use client'

import { useState } from 'react'
import { vendreCopy as c } from '@/lib/copy/vendre'
import v from '@/components/vendre/vendre.module.css'
import UnitListingForm from './unit-form'
import LotListingForm from './lot-form'

/**
 * Bascule « Une monture / Un lot » en tête du formulaire (maquette), à la
 * place des deux cartes de choix. Même logique qu'avant : changer de type
 * repart d'un formulaire vide.
 *
 * Le contrôle d'accès (compte validé, abonnement actif) est fait côté serveur
 * dans page.tsx : ce composant n'est monté que si l'accès est accordé. Le
 * rappel d'emballage (lib/shipping.ts) reste en tête de chaque formulaire.
 */
export function ListingTypePicker({
  initialType = 'unit',
  sellerCity,
}: {
  initialType?: 'unit' | 'lot'
  sellerCity: string | null
}) {
  const [selectedType, setSelectedType] = useState<'unit' | 'lot'>(initialType)

  const typeSwitch = (
    <fieldset className={v.field}>
      <legend className="sr-only">{c.typeLabel}</legend>
      <div className={`${v.seg} ${v.segInline}`}>
        {(
          [
            ['unit', c.typeUnit],
            ['lot', c.typeLot],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className={v.segOption}>
            <input
              type="radio"
              name="listing-type"
              value={value}
              checked={selectedType === value}
              onChange={() => setSelectedType(value)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )

  return selectedType === 'unit' ? (
    <UnitListingForm typeSwitch={typeSwitch} sellerCity={sellerCity} />
  ) : (
    <LotListingForm typeSwitch={typeSwitch} sellerCity={sellerCity} />
  )
}

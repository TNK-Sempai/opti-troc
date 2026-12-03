'use client'

import { useState } from 'react'
import { isItemCategory, isOfferCategory, type OfferCategoryKey } from '@/lib/product-categories'
import { CategoryTiles } from '@/components/vendre/CategoryTiles'
import { ItemListingForm } from '@/components/vendre/ItemListingForm'
import UnitListingForm from './unit-form'
import LotListingForm from './lot-form'

/**
 * « Que vendez-vous ? » (bloc 13, maquette VendreProduit) : 6 tuiles à la
 * place de la bascule Monture / Lot. Monture et lot ouvrent les formulaires
 * du bloc 9 ; les 4 autres catégories le formulaire produit. Changer de
 * tuile repart d'un formulaire vide, comme avant.
 *
 * Le contrôle d'accès (compte validé, abonnement actif) est fait côté serveur
 * dans page.tsx : ce composant n'est monté que si l'accès est accordé. Le
 * rappel d'emballage (lib/shipping.ts) reste en tête de chaque formulaire.
 */
export function ListingTypePicker({
  initialType = 'monture',
  sellerCity,
}: {
  initialType?: string
  sellerCity: string | null
}) {
  const [selected, setSelected] = useState<OfferCategoryKey>(
    initialType === 'unit' ? 'monture' : isOfferCategory(initialType) ? initialType : 'monture'
  )

  const tiles = <CategoryTiles value={selected} onChange={setSelected} />

  if (selected === 'monture') return <UnitListingForm typeSwitch={tiles} sellerCity={sellerCity} />
  if (selected === 'lot') return <LotListingForm typeSwitch={tiles} sellerCity={sellerCity} />
  if (isItemCategory(selected)) {
    // La clé remet le formulaire à zéro quand on change de catégorie.
    return <ItemListingForm key={selected} category={selected} tiles={tiles} sellerCity={sellerCity} />
  }
  return null
}

'use client'

import { ProductIcon } from '@/components/shop/ProductIcon'
import { OFFER_CATEGORIES, type OfferCategoryKey } from '@/lib/product-categories'
import { productFormCopy } from '@/lib/copy/produits'
import v from './vendre.module.css'

/**
 * « Que vendez-vous ? » : les 6 tuiles de la maquette VendreProduit.
 * Groupe de boutons radio (clavier et lecteurs d'écran), libellés et
 * pictogrammes tirés de lib/product-categories.ts.
 */
export function CategoryTiles({
  value,
  onChange,
}: {
  value: OfferCategoryKey
  onChange: (value: OfferCategoryKey) => void
}) {
  return (
    <fieldset className={v.catGrid}>
      <legend className="sr-only">{productFormCopy.pickLabel}</legend>
      {OFFER_CATEGORIES.map((c) => {
        const on = c.key === value
        return (
          <label key={c.key} className={`${v.cat} ${on ? v.catOn : ''}`}>
            <input
              type="radio"
              name="offer-category"
              value={c.key}
              checked={on}
              onChange={() => onChange(c.key)}
            />
            <span className={v.catIc}>
              <ProductIcon category={c.key} />
            </span>
            <span>
              <span className={v.catT}>{c.tile}</span>
              <span className={v.hint}>{c.examples}</span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}

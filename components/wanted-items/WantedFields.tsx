'use client'

import { useState } from 'react'
import { wantedDashboardCopy } from '@/lib/copy/wanted'
import { productWantedCopy } from '@/lib/copy/produits'
import { ITEM_CATEGORIES, ITEM_CATEGORY_KEYS, OFFER_CATEGORIES, isItemCategory } from '@/lib/product-categories'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'
import w from './wanted.module.css'

export interface WantedDefaults {
  category?: string | null
  item_type?: string | null
  title?: string | null
  brand?: string | null
  model?: string | null
  reference?: string | null
  description?: string | null
  max_price?: number | null
  size_lens?: number | null
  size_bridge?: number | null
  size_temple?: number | null
}

/** Catégories proposées : montures et produits (pas de recherche de lot). */
const WANTED_CATEGORIES = OFFER_CATEGORIES.filter((c) => c.key === 'monture' || ITEM_CATEGORY_KEYS.includes(c.key as never))

/**
 * Champs d'une recherche, partagés par la création et la modification.
 * Bloc 13 : catégorie en premier. Monture : champs actuels. Produit : type,
 * titre, marque facultative, budget.
 */
export function WantedFields({ idPrefix, defaults = {} }: { idPrefix: string; defaults?: WantedDefaults }) {
  const f = wantedDashboardCopy.form
  const pw = productWantedCopy
  const input = `${s.input} ${p.formInput}`
  const [category, setCategory] = useState(defaults.category && defaults.category !== 'lot' ? defaults.category : 'monture')

  const categoryField = (
    <label className={p.field}>
      <span className={p.fieldLabel}>{pw.category}</span>
      <select
        className={`${s.select} ${p.formInput}`}
        name="category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        {WANTED_CATEGORIES.map((c) => (
          <option key={c.key} value={c.key}>
            {c.pill}
          </option>
        ))}
      </select>
    </label>
  )

  const budgetField = (
    <label className={p.field}>
      <span className={p.fieldLabel}>{f.budget}</span>
      <span className={w.euro}>
        <input
          className={input}
          name="max_price"
          type="number"
          step="0.01"
          min="0"
          placeholder={f.budgetPlaceholder}
          defaultValue={defaults.max_price ?? ''}
        />
        <span aria-hidden="true">€</span>
      </span>
    </label>
  )

  if (isItemCategory(category)) {
    const def = ITEM_CATEGORIES[category]
    return (
      <>
        {categoryField}
        <label className={p.field}>
          <span className={p.fieldLabel}>
            {pw.type} <small className={s.hint}>{pw.optional}</small>
          </span>
          <select
            key={category}
            className={`${s.select} ${p.formInput}`}
            name="item_type"
            defaultValue={defaults.category === category ? defaults.item_type ?? '' : ''}
          >
            <option value="">{pw.typeAny}</option>
            {def.types.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className={p.field}>
          <span className={p.fieldLabel}>{pw.title}</span>
          <input
            className={input}
            name="title"
            required
            minLength={3}
            maxLength={120}
            placeholder={def.titlePlaceholder}
            defaultValue={defaults.title ?? ''}
          />
        </label>
        <label className={p.field}>
          <span className={p.fieldLabel}>
            {pw.brand} <small className={s.hint}>{pw.optional}</small>
          </span>
          <input className={input} name="brand" maxLength={100} defaultValue={defaults.brand ?? ''} />
        </label>
        {budgetField}
      </>
    )
  }

  return (
    <>
      {categoryField}
      <label className={p.field}>
        <span className={p.fieldLabel}>{f.brand}</span>
        <input className={input} name="brand" required placeholder={f.brandPlaceholder} defaultValue={defaults.brand ?? ''} />
      </label>
      <label className={p.field}>
        <span className={p.fieldLabel}>
          {f.model} <small className={s.hint}>{f.optional}</small>
        </span>
        <input className={input} name="model" placeholder={f.modelPlaceholder} defaultValue={defaults.model ?? ''} />
      </label>
      <label className={p.field}>
        <span className={p.fieldLabel}>
          {f.reference} <small className={s.hint}>{f.optional}</small>
        </span>
        <input className={input} name="reference" placeholder={f.referencePlaceholder} defaultValue={defaults.reference ?? ''} />
      </label>
      <fieldset className={p.field}>
        <legend className={p.fieldLabel}>
          {f.calibre} <small className={s.hint}>{f.optional}</small>
        </legend>
        <div className={w.sizes}>
          {(
            [
              ['size_lens', f.lens, f.lensPlaceholder, 30, 70],
              ['size_bridge', f.bridge, f.bridgePlaceholder, 10, 30],
              ['size_temple', f.temple, f.templePlaceholder, 110, 160],
            ] as const
          ).map(([name, label, placeholder, min, max]) => (
            <label key={name} className={p.field} htmlFor={`${idPrefix}-${name}`}>
              <span className={s.hint}>{label}</span>
              <input
                id={`${idPrefix}-${name}`}
                className={`${input} ${w.sizeInput}`}
                name={name}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                step={1}
                placeholder={placeholder}
                defaultValue={defaults[name] ?? ''}
              />
            </label>
          ))}
        </div>
        <span className={s.hint}>{f.calibreHint}</span>
      </fieldset>
      {budgetField}
      <label className={p.field}>
        <span className={p.fieldLabel}>
          {f.details} <small className={s.hint}>{f.optional}</small>
        </span>
        <textarea
          className={`${s.input} ${w.textarea}`}
          name="description"
          placeholder={f.detailsPlaceholder}
          defaultValue={defaults.description ?? ''}
        />
      </label>
    </>
  )
}

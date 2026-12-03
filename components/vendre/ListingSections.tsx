'use client'

/**
 * Sections communes à la création et à la modification (unité et lot).
 * Les champs arrivent déjà enregistrés (UseFormRegisterReturn) : chaque
 * formulaire garde son schéma et sa logique d'envoi.
 */
import type { UseFormRegisterReturn } from 'react-hook-form'
import { formatCalibre, listingCopy } from '@/lib/copy/listing'
import { shopCopy } from '@/lib/copy/shop'
import { homeListings } from '@/lib/copy/home'
import { STATE_CARDS, vendreCopy as c } from '@/lib/copy/vendre'
import shop from '@/components/shop/shop.module.css'
import v from './vendre.module.css'
import { CalibrePreview, FieldError, Section, Stepper, VIcon, toSize } from './VendreParts'

const inputClass = (invalid?: boolean, extra = '') => `${shop.input} ${v.input} ${invalid ? v.inputInvalid : ''} ${extra}`

/* Calibre, coloris, matière ------------------------------------------------ */

export interface KnownCalibre {
  id: string
  size_lens: string | null
  size_bridge: string | null
  size_temple: string | null
}

export function CalibreSection({
  n,
  sizes,
  onSize,
  known = [],
  colorFrame,
  colorLens,
  material,
}: {
  n: number
  sizes: { lens: string; bridge: string; temple: string }
  onSize: (key: 'sizeLens' | 'sizeBridge' | 'sizeTemple', value: string) => void
  known?: KnownCalibre[]
  colorFrame: UseFormRegisterReturn
  colorLens: UseFormRegisterReturn
  material: UseFormRegisterReturn
}) {
  const chips = [
    ...new Map(
      known
        .filter((r) => toSize(r.size_lens) && toSize(r.size_bridge) && toSize(r.size_temple))
        .map((r) => [`${r.size_lens}-${r.size_bridge}-${r.size_temple}`, r])
    ).values(),
  ]
  return (
    <Section n={n} title={c.calibre.title} hint={c.calibre.hint}>
      {chips.length > 0 && (
        <div className={v.chips}>
          <span className={v.hint}>{c.calibre.known}</span>
          {chips.map((r) => {
            const on = r.size_lens === sizes.lens && r.size_bridge === sizes.bridge && r.size_temple === sizes.temple
            return (
              <button
                key={r.id}
                type="button"
                className={`${v.chip} ${on ? v.chipOn : ''}`}
                aria-pressed={on}
                onClick={() => {
                  onSize('sizeLens', r.size_lens || '')
                  onSize('sizeBridge', r.size_bridge || '')
                  onSize('sizeTemple', r.size_temple || '')
                }}
              >
                {formatCalibre(r.size_lens, r.size_bridge, r.size_temple)}
              </button>
            )
          })}
        </div>
      )}
      <CalibrePreview lens={sizes.lens} bridge={sizes.bridge} temple={sizes.temple} />
      <div className={v.grid3}>
        <Stepper id="sizeLens" kind="lens" label={c.calibre.lens} value={sizes.lens} onChange={(x) => onSize('sizeLens', x)} />
        <Stepper id="sizeBridge" kind="bridge" label={c.calibre.bridge} value={sizes.bridge} onChange={(x) => onSize('sizeBridge', x)} />
        <Stepper id="sizeTemple" kind="temple" label={c.calibre.temple} value={sizes.temple} onChange={(x) => onSize('sizeTemple', x)} />
      </div>
      <div className={v.grid3}>
        <div className={v.field}>
          <label htmlFor="colorFrame" className={v.label}>
            {c.calibre.colorFrame}
          </label>
          <input id="colorFrame" className={inputClass()} placeholder={c.calibre.colorFramePlaceholder} {...colorFrame} />
        </div>
        <div className={v.field}>
          <label htmlFor="colorLens" className={v.label}>
            {c.calibre.colorLens}
          </label>
          <input id="colorLens" className={inputClass()} placeholder={c.calibre.colorLensPlaceholder} {...colorLens} />
        </div>
        <div className={v.field}>
          <label htmlFor="material" className={v.label}>
            {c.calibre.material}
          </label>
          <input id="material" className={inputClass()} placeholder={c.calibre.materialPlaceholder} {...material} />
        </div>
      </div>
    </Section>
  )
}

/* Prix, description et option ---------------------------------------------- */

export function PriceSection({
  n,
  priceLabel,
  descriptionLabel,
  descriptionPlaceholder,
  price,
  description,
  descLength,
  option,
  optionLabel,
  optionHint,
  deliveryOptions = [],
  errors,
}: {
  n: number
  priceLabel: string
  descriptionLabel: string
  descriptionPlaceholder: string
  price: UseFormRegisterReturn
  description: UseFormRegisterReturn
  descLength: number
  /** Option propre au type (vente partielle d'un lot), facultative. */
  option?: UseFormRegisterReturn
  optionLabel?: string
  optionHint?: string
  /** Remise en main propre et envoi possible (bloc 13), côte à côte. */
  deliveryOptions?: { field: UseFormRegisterReturn; label: string; hint: string }[]
  errors: { price?: string; description?: string; delivery?: string }
}) {
  return (
    <Section n={n} title={c.price.title}>
      <div className={`${v.field} ${v.priceField}`}>
        <label htmlFor="price" className={v.label}>
          {priceLabel}
        </label>
        <span className={v.priceBox}>
          <input
            id="price"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            className={inputClass(!!errors.price, v.priceInput)}
            aria-invalid={errors.price ? true : undefined}
            {...price}
          />
          <span className={v.priceUnit} aria-hidden="true">
            €
          </span>
        </span>
        <FieldError message={errors.price} />
      </div>

      <div className={v.field}>
        <label htmlFor="description" className={v.label}>
          {descriptionLabel}
        </label>
        <textarea
          id="description"
          className={inputClass(!!errors.description, v.textarea)}
          placeholder={descriptionPlaceholder}
          maxLength={2000}
          aria-describedby="description-count"
          aria-invalid={errors.description ? true : undefined}
          {...description}
        />
        <span id="description-count" className={v.counter}>
          <span>{c.price.minChars}</span>
          <span>{c.price.counter(descLength)}</span>
        </span>
        <FieldError message={errors.description} />
      </div>

      {option && (
        <label className={v.checkRow}>
          <input type="checkbox" {...option} />
          <span>
            <b>{optionLabel}</b>
            <span className={v.hint}>{optionHint}</span>
          </span>
        </label>
      )}

      {deliveryOptions.length > 0 && (
        <div className={v.optionGrid}>
          {deliveryOptions.map((o) => (
            <label key={o.label} className={v.checkRow}>
              <input type="checkbox" {...o.field} />
              <span>
                <b>{o.label}</b>
                <span className={v.hint}>{o.hint}</span>
              </span>
            </label>
          ))}
        </div>
      )}
      <FieldError message={errors.delivery} />
    </Section>
  )
}

/* Articles d'un lot -------------------------------------------------------- */

export interface LotItemFields {
  brand: UseFormRegisterReturn
  model: UseFormRegisterReturn
  reference: UseFormRegisterReturn
  quantity: UseFormRegisterReturn
}

export function LotItemsSection({
  n,
  count,
  fieldsFor,
  stateOf,
  onState,
  onAdd,
  onRemove,
  invalidItems,
  error,
}: {
  n: number
  /** Identifiants stables des lignes (useFieldArray). */
  count: string[]
  fieldsFor: (index: number) => LotItemFields
  stateOf: (index: number) => string | undefined
  onState: (index: number, value: (typeof STATE_CARDS)[number]['value']) => void
  onAdd: () => void
  onRemove: (index: number) => void
  invalidItems: boolean[]
  error?: string
}) {
  const l = c.lot
  return (
    <Section n={n} title={l.itemsTitle} hint={l.itemsHint}>
      <ol className={v.items}>
        {count.map((key, i) => {
          const f = fieldsFor(i)
          const bad = invalidItems[i]
          return (
            <li key={key} className={v.item}>
              <div className={v.itemHead}>
                <b>{l.item(i + 1)}</b>
                {count.length > 1 && (
                  <button type="button" className={v.iconBtn} onClick={() => onRemove(i)} aria-label={l.removeItem(i + 1)}>
                    <VIcon name="trash" small />
                  </button>
                )}
              </div>
              <div className={v.itemGrid}>
                <div className={v.field}>
                  <label htmlFor={`items.${i}.brand`} className={v.label}>
                    {l.brand}
                  </label>
                  <input id={`items.${i}.brand`} className={inputClass(bad)} placeholder={c.model.brandPlaceholder} {...f.brand} />
                </div>
                <div className={v.field}>
                  <label htmlFor={`items.${i}.model`} className={v.label}>
                    {l.model}
                  </label>
                  <input id={`items.${i}.model`} className={inputClass(bad)} placeholder={c.model.modelPlaceholder} {...f.model} />
                </div>
                <div className={v.field}>
                  <label htmlFor={`items.${i}.reference`} className={v.label}>
                    {l.reference}
                    <small>{c.model.optional}</small>
                  </label>
                  <input id={`items.${i}.reference`} className={inputClass()} placeholder={c.model.referencePlaceholder} {...f.reference} />
                </div>
              </div>
              <div className={v.itemGrid2}>
                <div className={v.field}>
                  <label htmlFor={`items.${i}.state`} className={v.label}>
                    {l.state}
                  </label>
                  <select
                    id={`items.${i}.state`}
                    className={`${shop.select} ${v.input}`}
                    value={stateOf(i) ?? ''}
                    onChange={(e) => onState(i, e.target.value as (typeof STATE_CARDS)[number]['value'])}
                  >
                    {STATE_CARDS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={v.field}>
                  <label htmlFor={`items.${i}.quantity`} className={v.label}>
                    {l.quantity}
                  </label>
                  <input
                    id={`items.${i}.quantity`}
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    className={inputClass(bad)}
                    {...f.quantity}
                  />
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <FieldError message={error} />
      <button type="button" className={`${shop.btn} ${shop.btnLine} ${v.addItem}`} onClick={onAdd}>
        <VIcon name="plus" />
        {l.addItem}
      </button>
    </Section>
  )
}

/** Titre, contenu et badge d'un lot, comme sur la carte de /shop. */
export function lotPreview(items: { brand?: string; quantity?: number }[]) {
  const brands = new Set(items.map((i) => i.brand?.trim()).filter((b): b is string => !!b))
  const pieces = items.reduce((sum, i) => sum + (Number.isFinite(i.quantity) ? Number(i.quantity) : 0), 0)
  const refs = items.filter((i) => i.brand?.trim()).length
  return {
    title: listingCopy.lotTitle(brands.size === 1 ? [...brands][0] : null),
    spec: refs > 0 && pieces > 0 ? shopCopy.card.lotSpec(pieces, refs) : null,
    badge: pieces > 0 ? `${homeListings.lotBadge} · ${pieces}` : homeListings.lotBadge,
  }
}

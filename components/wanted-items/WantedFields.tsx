import { wantedDashboardCopy } from '@/lib/copy/wanted'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'
import w from './wanted.module.css'

export interface WantedDefaults {
  brand?: string | null
  model?: string | null
  reference?: string | null
  description?: string | null
  max_price?: number | null
  size_lens?: number | null
  size_bridge?: number | null
  size_temple?: number | null
}

/** Champs d'une recherche, partagés par la création et la modification. */
export function WantedFields({ idPrefix, defaults = {} }: { idPrefix: string; defaults?: WantedDefaults }) {
  const f = wantedDashboardCopy.form
  const input = `${s.input} ${p.formInput}`
  return (
    <>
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

'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Sheet, SheetContent, SheetTitle, SheetClose } from '@/components/ui/sheet'
import { useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { Icon } from './ShopIcons'
import s from './shop.module.css'

const BRANDS_VISIBLE = 8

/** Met à jour un ou plusieurs paramètres d'URL et revient à la première page. */
function useUpdateParams() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  return (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, value)
    }
    params.delete('page')
    params.delete('pageSize')
    const query = params.toString()
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }
}

export function SortSelect({ value, className }: { value: string; className?: string }) {
  const { shopCopy } = useCopy('shop')
  const update = useUpdateParams()
  return (
    <label className={`${s.sortLabel} ${className ?? ''}`}>
      <span>{shopCopy.sort.label}</span>
      <select
        className={s.select}
        value={value}
        onChange={(e) => update({ sort: e.target.value === 'recent' ? null : e.target.value })}
      >
        {shopCopy.sort.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ViewToggle({ view }: { view: 'grid' | 'list' }) {
  const { shopCopy } = useCopy('shop')
  const update = useUpdateParams()
  return (
    <div className={s.seg} role="group" aria-label={shopCopy.view.label}>
      <button
        type="button"
        aria-label={shopCopy.view.grid}
        aria-pressed={view === 'grid'}
        onClick={() => update({ view: null })}
      >
        <Icon name="grid" />
      </button>
      <button
        type="button"
        aria-label={shopCopy.view.list}
        aria-pressed={view === 'list'}
        onClick={() => update({ view: 'list' })}
      >
        <Icon name="list" />
      </button>
    </div>
  )
}

interface FilterValues {
  type: string | null
  brand: string | null
  gender: string | null
  category: string | null
  state: string | null
  minPrice: number | null
  maxPrice: number | null
}

interface FilterPanelProps {
  brands: string[]
  values: FilterValues
}

function FilterPanel({ brands, values }: FilterPanelProps) {
  const { shopCopy } = useCopy('shop')
  const fc = shopCopy.filters
  const { listingCategoryLabels, listingGenderLabels, listingStateLabels } = useCopy('listing')
  const update = useUpdateParams()
  const [brandQuery, setBrandQuery] = useState('')
  const [showAllBrands, setShowAllBrands] = useState(false)

  const visibleBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase()
    const list = q ? brands.filter((b) => b.toLowerCase().includes(q)) : brands
    return q || showAllBrands ? list : list.slice(0, BRANDS_VISIBLE)
  }, [brands, brandQuery, showAllBrands])

  const unitFilters = values.type === 'unit'

  const toggle = (key: string, current: string | null, value: string) =>
    update({ [key]: current === value ? null : value })

  function applyPrice(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    update({
      minPrice: String(data.get('minPrice') ?? '').trim() || null,
      maxPrice: String(data.get('maxPrice') ?? '').trim() || null,
    })
  }

  return (
    <div>
      <fieldset className={s.fGroup}>
        <legend className={s.label}>{fc.type}</legend>
        <div className={`${s.seg} ${s.segFull}`}>
          {fc.typeOptions.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={(values.type ?? '') === option.value}
              onClick={() => update({ type: option.value || null, categorie: null })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Marque, état, genre et catégorie : propres aux montures (bloc 13). */}
      {unitFilters && brands.length > 0 && (
        <fieldset className={s.fGroup}>
          <legend className={s.label}>{fc.brand}</legend>
          <label className={`${s.search} ${s.miniSearch}`}>
            <Icon name="search" small />
            <input
              type="search"
              aria-label={fc.brandSearch}
              placeholder={fc.brandSearch}
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
            />
          </label>
          <label className={s.checkRow}>
            <input
              type="radio"
              className={s.check}
              name="brand"
              checked={!values.brand}
              onChange={() => update({ brand: null, model: null })}
            />
            {fc.brandAll}
          </label>
          {visibleBrands.map((brand) => (
            <label key={brand} className={s.checkRow}>
              <input
                type="radio"
                className={s.check}
                name="brand"
                checked={values.brand === brand}
                onChange={() => update({ brand, model: null })}
              />
              {brand}
            </label>
          ))}
          {visibleBrands.length === 0 && <p className={s.hint}>{fc.brandNone}</p>}
          {!brandQuery && brands.length > BRANDS_VISIBLE && (
            <button type="button" className={`${s.textBtn} ${s.link}`} onClick={() => setShowAllBrands((v) => !v)}>
              {showAllBrands ? fc.brandLess : fc.brandMore}
            </button>
          )}
        </fieldset>
      )}

      {unitFilters && (
        <>
      <fieldset className={s.fGroup}>
        <legend className={s.label}>{fc.state}</legend>
        <label className={s.checkRow}>
          <input
            type="radio"
            className={s.check}
            name="state"
            checked={!values.state}
            onChange={() => update({ state: null })}
          />
          {fc.stateAll}
        </label>
        {Object.entries(listingStateLabels).map(([value, label]) => (
          <label key={value} className={s.checkRow}>
            <input
              type="radio"
              className={s.check}
              name="state"
              checked={values.state === value}
              onChange={() => update({ state: value })}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <fieldset className={s.fGroup}>
        <legend className={s.label}>{fc.gender}</legend>
        <div className={s.chipRow}>
          {Object.entries(listingGenderLabels).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={s.chip}
              aria-pressed={values.gender === value}
              onClick={() => toggle('gender', values.gender, value)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={s.fGroup}>
        <legend className={s.label}>{fc.category}</legend>
        <div className={s.chipRow}>
          {Object.entries(listingCategoryLabels).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={s.chip}
              aria-pressed={values.category === value}
              onClick={() => toggle('category', values.category, value)}
            >
              {label}
            </button>
          ))}
        </div>
      </fieldset>
        </>
      )}

      <fieldset className={s.fGroup}>
        <legend className={s.label}>{fc.price}</legend>
        {/* La clé force la remise à zéro des champs quand l'URL change. */}
        <form
          key={`${values.minPrice ?? ''}-${values.maxPrice ?? ''}`}
          className={s.priceRow}
          onSubmit={applyPrice}
        >
          <input
            className={s.input}
            name="minPrice"
            inputMode="decimal"
            aria-label={fc.priceMin}
            placeholder={fc.priceMinPlaceholder}
            defaultValue={values.minPrice ?? ''}
          />
          <span className={s.muted}>{fc.priceTo}</span>
          <input
            className={s.input}
            name="maxPrice"
            inputMode="decimal"
            aria-label={fc.priceMax}
            placeholder={fc.priceMaxPlaceholder}
            defaultValue={values.maxPrice ?? ''}
          />
          <button type="submit" className={`${s.btn} ${s.btnLine} ${s.btnSm}`}>
            {fc.priceApply}
          </button>
        </form>
      </fieldset>
    </div>
  )
}

interface ShopFiltersProps extends FilterPanelProps {
  activeCount: number
  sort: string
}

/** Colonne de filtres (bureau) et feuille de filtres (sous 1100 px). */
export function ShopFilters({ brands, values, activeCount, sort }: ShopFiltersProps) {
  const { shopCopy } = useCopy('shop')
  const fc = shopCopy.filters
  const t = useTranslations('shop.shopCopy.filters')
  const [open, setOpen] = useState(false)
  const update = useUpdateParams()
  const clearAll = () =>
    update({ type: null, categorie: null, brand: null, model: null, gender: null, category: null, state: null, minPrice: null, maxPrice: null })

  return (
    <>
      <div className={s.toolbar}>
        <button type="button" className={`${s.btn} ${s.btnGold}`} onClick={() => setOpen(true)}>
          <Icon name="filter" />
          {t('open', { count: activeCount })}
        </button>
        <SortSelect value={sort} className={s.mobileSort} />
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className={`${s.page} w-full sm:max-w-md overflow-y-auto p-0 gap-0`}>
          <div className={s.sheetBody}>
            <div className={s.sheetHead}>
              <SheetTitle className={`${s.h2} ${s.sheetTitle}`}>
                {fc.title}
              </SheetTitle>
              <button type="button" className={`${s.textBtn} ${s.link}`} onClick={clearAll}>
                {fc.clear}
              </button>
            </div>
            <FilterPanel brands={brands} values={values} />
            <div className={s.sheetFoot}>
              <SheetClose asChild>
                <button type="button" className={`${s.btn} ${s.btnGold} ${s.btnBlock}`}>
                  {fc.showResults}
                </button>
              </SheetClose>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** Colonne de filtres, affichée en bureau seulement. */
export function ShopFilterAside({ brands, values }: FilterPanelProps) {
  const { shopCopy } = useCopy('shop')
  const fc = shopCopy.filters
  return (
    <aside className={`${s.aside} ${s.tHide}`} aria-label={fc.asideLabel}>
      <FilterPanel brands={brands} values={values} />
    </aside>
  )
}

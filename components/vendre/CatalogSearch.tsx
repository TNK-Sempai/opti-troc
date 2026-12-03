'use client'

/**
 * Recherche unique dans le catalogue existant (brands, models,
 * product_references), avec le client de session comme l'ancien formulaire.
 * Une suggestion choisie renvoie les mêmes identifiants qu'avant (brandId,
 * modelId, referenceId) ; « Saisie libre » bascule sur les champs manuels.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { vendreCopy as c } from '@/lib/copy/vendre'
import shop from '@/components/shop/shop.module.css'
import v from './vendre.module.css'
import { VIcon } from './VendreParts'

export interface CatalogPick {
  brandId: string
  brandName: string
  modelId: string
  modelName: string
  gender: string | null
  category: string | null
  referenceId: string | null
  reference: string | null
  material: string | null
}

const MAX_RESULTS = 8
const MIN_CHARS = 2

/** Mots de la recherche, sans les caractères qui ont un sens pour PostgREST. */
function words(q: string) {
  return q
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}-]/gu, ''))
    .filter((w) => w.length > 0)
    .slice(0, 4)
}

function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

type ModelRow = { id: string; name: string; gender: string | null; type: string | null; brand_id: string; brands: unknown }
type BrandRow = { id: string; name: string }

async function searchCatalog(q: string): Promise<CatalogPick[]> {
  const supabase = createClient()
  const ws = words(q)
  if (ws.length === 0) return []
  const anyName = (col: string) => ws.map((w) => `${col}.ilike.%${w}%`).join(',')

  const [byModel, byBrand, byRef] = await Promise.all([
    supabase
      .from('models')
      .select('id, name, gender, type, brand_id, brands!inner(id, name)')
      .eq('is_active', true)
      .or(anyName('name'))
      .limit(40),
    supabase.from('brands').select('id, name').eq('is_active', true).or(anyName('name')).limit(20),
    supabase
      .from('product_references')
      .select('id, reference, material_frame, model_id, models!inner(id, name, gender, type, brand_id, brands!inner(id, name))')
      .eq('is_active', true)
      .or(anyName('reference'))
      .limit(20),
  ])

  const models = new Map<string, ModelRow>()
  for (const m of (byModel.data ?? []) as ModelRow[]) models.set(m.id, m)
  const brandIds = ((byBrand.data ?? []) as BrandRow[]).map((b) => b.id)
  if (brandIds.length > 0) {
    const { data } = await supabase
      .from('models')
      .select('id, name, gender, type, brand_id, brands!inner(id, name)')
      .eq('is_active', true)
      .in('brand_id', brandIds)
      .limit(60)
    for (const m of (data ?? []) as ModelRow[]) models.set(m.id, m)
  }

  const matches = (text: string) => ws.every((w) => text.toLowerCase().includes(w))
  const picks: CatalogPick[] = []

  for (const r of byRef.data ?? []) {
    const m = one(r.models as unknown as ModelRow | ModelRow[])
    const b = one(m?.brands as BrandRow | BrandRow[] | null)
    if (!m || !b) continue
    if (!matches(`${b.name} ${m.name} ${r.reference}`)) continue
    picks.push({
      brandId: b.id,
      brandName: b.name,
      modelId: m.id,
      modelName: m.name,
      gender: m.gender,
      category: m.type,
      referenceId: r.id,
      reference: r.reference,
      material: r.material_frame,
    })
  }

  const modelList = [...models.values()].filter((m) => {
    const b = one(m.brands as BrandRow | BrandRow[] | null)
    return b && matches(`${b.name} ${m.name}`)
  })

  // Matière connue d'un modèle : première référence qui l'indique.
  const materials = new Map<string, string>()
  if (modelList.length > 0) {
    const { data } = await supabase
      .from('product_references')
      .select('model_id, material_frame')
      .eq('is_active', true)
      .in('model_id', modelList.map((m) => m.id))
      .not('material_frame', 'is', null)
    for (const r of data ?? []) {
      if (r.material_frame && !materials.has(r.model_id)) materials.set(r.model_id, r.material_frame)
    }
  }

  for (const m of modelList) {
    const b = one(m.brands as BrandRow | BrandRow[] | null) as BrandRow
    picks.push({
      brandId: b.id,
      brandName: b.name,
      modelId: m.id,
      modelName: m.name,
      gender: m.gender,
      category: m.type,
      referenceId: null,
      reference: null,
      material: materials.get(m.id) ?? null,
    })
  }

  return picks.slice(0, MAX_RESULTS)
}

function pickLabel(p: CatalogPick) {
  return [p.reference, p.material].filter(Boolean).join(' · ')
}

export function CatalogSearch({
  onPick,
  onFree,
  invalid,
}: {
  onPick: (pick: CatalogPick) => void
  onFree: (query: string) => void
  invalid?: boolean
}) {
  const listId = useId()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<CatalogPick[]>([])
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const query = q.trim()
    if (query.length < MIN_CHARS) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const found = await searchCatalog(query)
        if (!cancelled) {
          setResults(found)
          setActive(-1)
        }
      } catch {
        if (!cancelled) setResults([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [q])

  // Fermer la liste en cliquant ailleurs.
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const showList = open && q.trim().length >= MIN_CHARS
  const choose = (p: CatalogPick) => {
    setOpen(false)
    onPick(p)
  }

  return (
    <div className={v.searchWrap} ref={boxRef}>
      <label className={`${shop.search} ${v.search} ${invalid ? v.inputInvalid : ''}`}>
        <VIcon name="search" />
        <input
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={c.model.searchLabel}
          placeholder={c.model.searchPlaceholder}
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!showList) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(results.length - 1, i + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(-1, i - 1))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              if (active >= 0 && results[active]) choose(results[active])
            } else if (e.key === 'Escape') {
              setOpen(false)
            }
          }}
        />
        {q && (
          <button
            type="button"
            className={v.iconBtn}
            aria-label={c.model.clear}
            onClick={() => {
              setQ('')
              setResults([])
            }}
          >
            <VIcon name="close" small />
          </button>
        )}
      </label>

      {showList && (
        <div className={`${shop.panel} ${v.suggest}`}>
          <p className={v.suggestHead} aria-live="polite">
            {loading ? c.model.searching : c.model.catalogCount(results.length)}
          </p>
          <ul id={listId} role="listbox" aria-label={c.model.searchLabel} className={v.suggestList}>
            {results.map((p, i) => (
              <li key={`${p.modelId}-${p.referenceId ?? ''}`} role="option" aria-selected={i === active}>
                <button type="button" className={`${v.option} ${i === active ? v.optionActive : ''}`} onClick={() => choose(p)}>
                  <span className={v.optionThumb} aria-hidden="true">
                    <FrameDrawing />
                  </span>
                  <span className={v.optionText}>
                    <b>
                      {p.brandName} {p.modelName}
                    </b>
                    {pickLabel(p) && <span className={v.hint}>{pickLabel(p)}</span>}
                  </span>
                  <VIcon name="chevron" small />
                </button>
              </li>
            ))}
          </ul>
          {!loading && results.length === 0 && <p className={`${v.hint} ${v.suggestEmpty}`}>{c.model.nothing}</p>}
          <button
            type="button"
            className={v.freeBtn}
            onClick={() => {
              setOpen(false)
              onFree(q.trim())
            }}
          >
            {c.model.free(q.trim())}
          </button>
        </div>
      )}
    </div>
  )
}

/** Encadré « Trouvé dans le catalogue ». */
export function CatalogFound({ pick, onChange }: { pick: CatalogPick; onChange: () => void }) {
  return (
    <div className={v.found}>
      <span className={v.foundThumb} aria-hidden="true">
        <FrameDrawing />
      </span>
      <span className={v.foundText}>
        <span className={v.foundTag}>
          <VIcon name="check" small />
          {c.model.found}
        </span>
        <span className={v.foundName}>
          {pick.brandName} {pick.modelName}
        </span>
        {pickLabel(pick) && <span className={v.hint}>{pickLabel(pick)}</span>}
      </span>
      <button type="button" className={v.textBtn} onClick={onChange}>
        {c.model.change}
      </button>
    </div>
  )
}

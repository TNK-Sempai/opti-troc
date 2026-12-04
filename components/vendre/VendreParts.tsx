'use client'

/**
 * Éléments de l'éditeur d'annonce (bloc 9) : en-tête, sections numérotées,
 * choix segmentés, calibre, état, photos, aperçu et avancement. Sans logique
 * d'envoi : chaque formulaire garde la sienne.
 */
import { useEffect, useMemo, type FormEventHandler, type ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { CalibreDrawing } from '@/components/brand/CalibreDrawing'
import { STATE_CARDS, vendreCopy as c } from '@/lib/copy/vendre'
import { SHIPPING_SAFETY_NOTICE } from '@/lib/shipping'
import shop from '@/components/shop/shop.module.css'
import v from './vendre.module.css'

const P = {
  close: 'M6 6l12 12M18 6 6 18',
  check: 'm5 12 5 5 9-10',
  minus: 'M6 12h12',
  plus: 'M12 6v12M6 12h12',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  search: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm2 9-3.5-3.5',
  chevron: 'm9 6 6 6-6 6',
  alert: 'M12 8v5M12 16.5v.5M10.3 4.2 2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
} as const

export function VIcon({ name, small = false }: { name: keyof typeof P; small?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`${shop.icon} ${small ? shop.iconS : ''}`} aria-hidden="true">
      <path d={P[name]} />
    </svg>
  )
}

/* ------------------------------------------------------------------------ */
/* Cadre de l'éditeur                                                        */
/* ------------------------------------------------------------------------ */

interface EditorShellProps {
  title: string
  closeHref: string
  /** Bouton secondaire de l'en-tête (brouillon). */
  headerAction?: ReactNode
  headerHint?: string | null
  pct: number
  onSubmit: FormEventHandler<HTMLFormElement>
  children: ReactNode
  aside: ReactNode
  mobileBar: ReactNode
}

export function EditorShell({ title, closeHref, headerAction, headerHint, pct, onSubmit, children, aside, mobileBar }: EditorShellProps) {
  return (
    <div className={shop.page}>
      <form onSubmit={onSubmit} noValidate>
        <header className={v.bar}>
          <div className={v.barIn}>
            <Link href={closeHref} className={v.iconBtn} aria-label={c.close}>
              <VIcon name="close" />
            </Link>
            <span className={v.barTitle}>{title}</span>
            {headerHint && <span className={v.barHint}>{headerHint}</span>}
            {headerAction}
          </div>
          <div className={v.progress} aria-hidden="true">
            <div className={v.progressFill} style={{ width: `${pct}%` }} />
          </div>
        </header>
        <div className={v.wrap}>
          <div className={v.grid}>
            <div className={v.main}>{children}</div>
            <aside className={v.aside}>{aside}</aside>
          </div>
        </div>
        <div className={v.mobileBar}>{mobileBar}</div>
      </form>
    </div>
  )
}

/** Rappel d'emballage (lib/shipping.ts), même texte et même place qu'avant : en tête du formulaire. */
export function ShippingNotice() {
  return (
    <p role="note" className={v.status}>
      {SHIPPING_SAFETY_NOTICE}
    </p>
  )
}

export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p className={v.alert} role="alert">
      <VIcon name="alert" small />
      {message}
    </p>
  )
}

export function FieldError({ id, message }: { id?: string; message?: string | null }) {
  if (!message) return null
  return (
    <p id={id} className={v.error} role="alert">
      {message}
    </p>
  )
}

export function Section({
  n,
  title,
  hint,
  side,
  children,
  id,
}: {
  n: number
  title: string
  hint?: string
  side?: ReactNode
  children: ReactNode
  id?: string
}) {
  const headingId = id ?? `section-${n}`
  return (
    <section className={`${shop.panel} ${v.section}`} aria-labelledby={headingId}>
      <div className={v.sectionHead}>
        <div className={v.sectionTitle}>
          <span className={v.num} aria-hidden="true">
            {n}
          </span>
          <div>
            <h2 id={headingId} className={v.h2}>
              {title}
            </h2>
            {hint && <p className={v.hint}>{hint}</p>}
          </div>
        </div>
        {side && <span className={v.hint}>{side}</span>}
      </div>
      {children}
    </section>
  )
}

/* ------------------------------------------------------------------------ */
/* Choix segmentés                                                           */
/* ------------------------------------------------------------------------ */

export function SegRadio<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  inline = false,
}: {
  name: string
  legend: string
  options: readonly { value: T; label: string }[]
  value: T | undefined
  onChange: (value: T) => void
  error?: string
  inline?: boolean
}) {
  return (
    <fieldset className={v.field} aria-describedby={error ? `${name}-error` : undefined}>
      <legend className={v.label}>{legend}</legend>
      <div className={`${v.seg} ${v.segGap} ${inline ? v.segInline : ''} ${error ? v.segInvalid : ''}`}>
        {options.map((o) => (
          <label key={o.value} className={v.segOption}>
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  )
}

/* ------------------------------------------------------------------------ */
/* Calibre                                                                   */
/* ------------------------------------------------------------------------ */

const SIZE_RANGES = {
  lens: { min: 30, max: 70, start: 50 },
  bridge: { min: 10, max: 30, start: 18 },
  temple: { min: 100, max: 165, start: 140 },
} as const

export function toSize(value: string | null | undefined): number | null {
  const n = value ? parseInt(value, 10) : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

export function Stepper({
  id,
  label,
  kind,
  value,
  onChange,
}: {
  id: string
  label: string
  kind: keyof typeof SIZE_RANGES
  value: string
  onChange: (value: string) => void
}) {
  const r = SIZE_RANGES[kind]
  const step = (delta: number) => {
    const current = toSize(value)
    const next = current === null ? r.start : Math.min(r.max, Math.max(r.min, current + delta))
    onChange(String(next))
  }
  return (
    <div className={v.field}>
      <label htmlFor={id} className={v.label}>
        {label}
        <small>{c.calibre.unit}</small>
      </label>
      <div className={v.stepper}>
        <button type="button" onClick={() => step(-1)} aria-label={c.calibre.dec(label)}>
          <VIcon name="minus" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          maxLength={3}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
        />
        <button type="button" onClick={() => step(1)} aria-label={c.calibre.inc(label)}>
          <VIcon name="plus" />
        </button>
      </div>
    </div>
  )
}

/** Dessin coté qui suit la saisie ; grisé tant que le calibre est incomplet. */
export function CalibrePreview({ lens, bridge, temple }: { lens: string; bridge: string; temple: string }) {
  const l = toSize(lens)
  const b = toSize(bridge)
  const t = toSize(temple)
  const complete = l !== null && b !== null && t !== null
  return (
    <div className={`${v.drawing} ${complete ? '' : v.drawingEmpty}`} aria-hidden="true">
      <CalibreDrawing
        lens={l ?? SIZE_RANGES.lens.start}
        bridge={b ?? SIZE_RANGES.bridge.start}
        temple={t ?? SIZE_RANGES.temple.start}
        ink="var(--color-pine-teal)"
        muted="currentColor"
      />
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* État                                                                      */
/* ------------------------------------------------------------------------ */

export function StateCards({
  name,
  value,
  onChange,
  error,
}: {
  name: string
  value: string | undefined
  onChange: (value: (typeof STATE_CARDS)[number]['value']) => void
  error?: string
}) {
  return (
    <fieldset className={v.field} aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="sr-only">{c.state.title}</legend>
      <div className={v.states}>
        {STATE_CARDS.map((s) => (
          <label key={s.value} className={v.stateCard}>
            <input type="radio" name={name} value={s.value} checked={value === s.value} onChange={() => onChange(s.value)} />
            <span className={v.stateBody}>
              <span className={v.levels} aria-hidden="true">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={i <= s.level ? v.lvlOn : ''} />
                ))}
              </span>
              <span className={v.stateLabel}>{s.label}</span>
              <span className={v.hint}>{s.def}</span>
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  )
}

/* ------------------------------------------------------------------------ */
/* Photos                                                                    */
/* ------------------------------------------------------------------------ */

function useObjectUrls(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])
  return urls
}

interface PhotoGridProps {
  /** Photos déjà enregistrées (modification). */
  existing?: { id: string; photo_url: string }[]
  onRemoveExisting?: (id: string) => void
  files: File[]
  onFilesChange: (files: File[]) => void
  max: number
  /** Même filtre que components/ui/file-upload.tsx : les fichiers trop lourds sont ignorés. */
  maxSize?: number
  error?: string
}

/**
 * Photos dans l'ordre d'ajout (pas de réordonnancement dans le code actuel) :
 * la première sert de vignette. Ajout multiple, comme FileUpload.
 */
export function PhotoGrid({ existing = [], onRemoveExisting, files, onFilesChange, max, maxSize = 5000000, error }: PhotoGridProps) {
  const urls = useObjectUrls(files)
  const total = existing.length + files.length
  const all = [
    ...existing.map((p) => ({ key: p.id, src: p.photo_url, remove: () => onRemoveExisting?.(p.id) })),
    ...files.map((f, i) => ({
      key: `${f.name}-${i}`,
      src: urls[i],
      remove: () => onFilesChange(files.filter((_, j) => j !== i)),
    })),
  ]

  return (
    <div className={v.field}>
      <ul className={v.photos}>
        {all.map((p, i) => (
          <li key={p.key} className={`${v.photo} ${i === 0 ? v.photoFirst : ''}`}>
            {/* Aperçu local (blob:) ou photo Cloudinary : next/image n'apporte rien ici. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.src} alt={c.photos.alt(i + 1)} />
            {i === 0 && <span className={`${shop.badge} ${v.photoBadge}`}>{c.photos.thumb}</span>}
            <button type="button" className={v.photoRemove} onClick={p.remove} aria-label={c.photos.remove(i + 1)}>
              <VIcon name="close" small />
            </button>
          </li>
        ))}
        {total < max && (
          <li>
            <label className={v.addTile}>
              <VIcon name="camera" />
              {c.photos.add}
              <input
                type="file"
                accept="image/*"
                multiple
                aria-describedby="photos-limit"
                onChange={(e) => {
                  const picked = Array.from(e.target.files ?? []).filter((f) => f.size <= maxSize)
                  if (picked.length > 0) onFilesChange([...files, ...picked])
                  e.target.value = ''
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <span id="photos-limit" className={v.hint}>
        {c.photos.limit}
      </span>
      <FieldError message={error} />
    </div>
  )
}

/** Première photo : fichier local d'abord s'il n'y a pas de photo enregistrée. */
export function useFirstPhoto(existing: { photo_url: string }[], files: File[]): string | null {
  const first = files[0] ?? null
  const url = useMemo(() => (first ? URL.createObjectURL(first) : null), [first])
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])
  return existing[0]?.photo_url ?? url
}

/* ------------------------------------------------------------------------ */
/* Aperçu et avancement                                                      */
/* ------------------------------------------------------------------------ */

export function PreviewCard({
  photoUrl,
  title,
  spec,
  price,
  badge,
  badgeOk,
  where,
  fallback,
  categoryBadge,
}: {
  photoUrl: string | null
  title: string
  spec: string | null
  price: string | null
  badge: string | null
  badgeOk?: boolean
  where: string | null
  /** Sans photo : pictogramme de la catégorie (produits, bloc 13), sinon le dessin de monture. */
  fallback?: ReactNode
  /** Badge de catégorie en haut à droite (produits, bloc 13). */
  categoryBadge?: string | null
}) {
  return (
    <div className={v.field}>
      <div className={v.asideHead}>
        <span className={v.eyebrow}>{c.preview.title}</span>
        <span className={v.hint}>{c.preview.buyer}</span>
      </div>
      <div className={`${shop.card} ${v.previewCard}`} aria-label={c.preview.title}>
        <span className={`${shop.cardMedia} ${v.previewMedia}`}>
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="" />
          ) : (
            fallback ?? <FrameDrawing />
          )}
          {badge && <span className={`${shop.badge} ${badgeOk ? shop.badgeOk : ''}`}>{badge}</span>}
          {categoryBadge && <span className={`${shop.badge} ${v.previewCat}`}>{categoryBadge}</span>}
        </span>
        <span className={shop.cardBody}>
          <span className={shop.cardT}>{title}</span>
          <span className={shop.cardSpec}>{spec}</span>
          <span className={shop.cardFoot}>
            {price ? <span className={shop.price}>{price}</span> : <span />}
            {where && <span className={shop.where}>{where}</span>}
          </span>
        </span>
      </div>
    </div>
  )
}

export interface ReadyCheck {
  label: string
  ok: boolean
}

export function readiness(checks: ReadyCheck[]) {
  const done = checks.filter((x) => x.ok).length
  return checks.length ? Math.round((done / checks.length) * 100) : 0
}

export function ReadyPanel({ checks, pct }: { checks: ReadyCheck[]; pct: number }) {
  return (
    <div className={`${shop.panel} ${v.ready}`}>
      <div className={v.readyHead}>
        <span className={v.stateLabel}>{c.ready.title}</span>
        <span className={v.readyPct}>{pct} %</span>
      </div>
      <div className={v.readyBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={c.ready.title}>
        <div className={v.progressFill} style={{ width: `${pct}%` }} />
      </div>
      <ul className={v.checks}>
        {checks.map((x) => (
          <li key={x.label} className={`${v.check} ${x.ok ? v.checkOk : ''}`}>
            <span className={v.dot} aria-hidden="true">
              {x.ok && (
                <svg viewBox="0 0 24 24" className={shop.icon}>
                  <path d={P.check} />
                </svg>
              )}
            </span>
            {x.label}
            <span className="sr-only">{x.ok ? ' : fait' : ' : à faire'}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function MobileBarContent({
  title,
  pct,
  button,
}: {
  title: string
  pct: number
  button: ReactNode
}) {
  return (
    <>
      <span className={v.mobileText}>
        <b>{title}</b>
        <span>{c.ready.short(pct)}</span>
      </span>
      {button}
    </>
  )
}

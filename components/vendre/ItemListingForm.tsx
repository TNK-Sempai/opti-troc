'use client'

import { track } from '@/lib/analytics'

import { useState, type ReactNode } from 'react'
import { useRouter } from '@/i18n/navigation'
import { uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { euros } from '@/lib/copy/home'
import { vendreCopy as c } from '@/lib/copy/vendre'
import { deliveryCopy, productFormCopy as p } from '@/lib/copy/produits'
import { DRAFT_STATUS } from '@/lib/copy/listing-statuses'
import {
  ITEM_CATEGORIES,
  itemSpecLine,
  parseExpiry,
  type ItemCategoryKey,
} from '@/lib/product-categories'
import { validateItemInput, type ItemErrors, type ItemInput } from '@/lib/validations/item'
import { createItemListing } from '@/app/[locale]/(dashboard)/dashboard/listings/new/actions'
import { publishDraftListing, updateItemListing } from '@/app/[locale]/(dashboard)/dashboard/listings/[id]/edit/actions'
import { ProductIcon } from '@/components/shop/ProductIcon'
import shop from '@/components/shop/shop.module.css'
import v from './vendre.module.css'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'
import {
  EditorShell,
  FieldError,
  FormAlert,
  MobileBarContent,
  PhotoGrid,
  PreviewCard,
  ReadyPanel,
  Section,
  ShippingNotice,
  readiness,
  useFirstPhoto,
} from './VendreParts'

const MAX_PHOTOS = 5

export const EMPTY_ITEM_INPUT: Omit<ItemInput, 'category'> = {
  itemType: '',
  title: '',
  brand: '',
  model: '',
  reference: '',
  year: '',
  color: '',
  capacity: '',
  dimensions: '',
  compatibility: '',
  condition: '',
  expiry: '',
  lastService: '',
  quantity: 1,
  price: NaN,
  description: '',
  allowHandDelivery: true,
  allowShipping: false,
}

interface ItemListingFormProps {
  category: ItemCategoryKey
  /** Création : tuiles « Que vendez-vous ? ». Absentes en modification. */
  tiles?: ReactNode
  sellerCity: string | null
  /** Modification : annonce existante. */
  listing?: { id: string; status: string }
  initial?: Partial<ItemInput>
  existingPhotos?: { id: string; photo_url: string }[]
}

/**
 * Formulaire produit (bloc 13), maquette VendreProduit : type, titre, champs,
 * état avec définitions, photos 1 à 5, prix, quantité et remise. Tout ce qui
 * dépend de la catégorie vient de lib/product-categories.ts. Brouillon,
 * aperçu et « Annonce prête à N % » : même fonctionnement que les montures.
 */
export function ItemListingForm({ category, tiles, sellerCity, listing, initial, existingPhotos = [] }: ItemListingFormProps) {
  const locale = useLocale() as AppLocale
  const router = useRouter()
  const def = ITEM_CATEGORIES[category]
  const editing = !!listing
  const isDraft = listing?.status === DRAFT_STATUS

  const [values, setValues] = useState<ItemInput>({ ...EMPTY_ITEM_INPUT, ...initial, category })
  const [files, setFiles] = useState<File[]>([])
  const [keptPhotos, setKeptPhotos] = useState(existingPhotos)
  const [errors, setErrors] = useState<ItemErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [tried, setTried] = useState(false)

  // Les types et états dépendent de la catégorie : une valeur d'une autre
  // catégorie est oubliée (création seulement, la catégorie est figée ensuite).
  const typeOk = def.types.some((t) => t.value === values.itemType)
  const stateOk = def.states.some((s) => s.value === values.condition)

  function set<K extends keyof ItemInput>(key: K, value: ItemInput[K]) {
    setValues((prev) => {
      const next = { ...prev, [key]: value }
      if (tried) {
        const res = validateItemInput(next)
        setErrors(res.ok ? {} : res.errors)
      }
      return next
    })
  }

  const current: ItemInput = {
    ...values,
    category,
    itemType: typeOk ? values.itemType : '',
    condition: stateOk ? values.condition : '',
  }
  const photoCount = keptPhotos.length + files.length

  async function uploadNew() {
    if (files.length === 0) return []
    setProgress(c.uploadingPhotos)
    return uploadMultipleFiles(files, 'opti-troc/listings')
  }

  async function save(asDraft: boolean) {
    setError(null)
    const checked = validateItemInput(current, { draft: asDraft })
    const photoMissing = !asDraft && photoCount === 0
    if (!checked.ok || photoMissing) {
      setErrors(checked.ok ? {} : checked.errors)
      setTried(true)
      setError(photoMissing && checked.ok ? p.errors.photos : c.fixErrors)
      return
    }
    if (asDraft) setSavingDraft(true)
    else setSubmitting(true)
    try {
      const photosUrls = await uploadNew()
      if (editing && listing) {
        setProgress(c.updating)
        const result = await updateItemListing({
          ...current,
          listingId: listing.id,
          existingPhotoIds: keptPhotos.map((x) => x.id),
          newPhotosUrls: photosUrls,
        })
        if (!result.success) throw new Error(result.error)
        if (isDraft && !asDraft) {
          setProgress(c.publishing)
          const published = await publishDraftListing(listing.id)
          if (!published.success) throw new Error(published.error)
          track('publish_listing', { category })
          router.push('/dashboard/listings')
        } else if (isDraft) {
          router.push('/dashboard/listings?status=draft')
        } else {
          router.push(`/dashboard/listings/${listing.id}`)
        }
        return
      }
      setProgress(asDraft ? c.savingDraft : c.creating)
      const result = await createItemListing({ ...current, photosUrls }, { asDraft })
      if (!result.success) throw new Error(result.error)
      if (!asDraft) track('publish_listing', { category })
      router.push(asDraft ? '/dashboard/listings?status=draft' : '/dashboard/listings')
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setSubmitting(false)
      setSavingDraft(false)
    }
  }

  // ---- Avancement et aperçu -------------------------------------------------
  const requiredOk = def.fields.every((f) => !f.required || !!current[f.key]?.trim()) && (!def.expiry || !!parseExpiry(current.expiry))
  const price = Number.isFinite(current.price) && current.price > 0 ? current.price : null
  const deliveryOk = current.allowHandDelivery || current.allowShipping
  const checks = [
    { label: p.ready.type, ok: !!current.itemType },
    { label: p.ready.title, ok: current.title.trim().length >= 3 },
    { label: p.ready.fields, ok: requiredOk },
    { label: p.ready.state, ok: !!current.condition },
    { label: p.ready.photo, ok: photoCount > 0 },
    { label: p.ready.price, ok: price !== null },
    { label: p.ready.description, ok: current.description.trim().length >= 20 },
    { label: p.ready.delivery, ok: deliveryOk },
  ]
  const pct = readiness(checks)
  const canPublish = validateItemInput(current).ok && photoCount > 0
  const busy = submitting || savingDraft
  const firstPhoto = useFirstPhoto(keptPhotos, files)
  const state = def.states.find((s) => s.value === current.condition) ?? null
  const previewTitle = current.title.trim() || p.previewUntitled
  const previewSpec = itemSpecLine({
    category,
    item_type: current.itemType,
    brand: current.brand,
    model: current.model,
    year: Number(current.year) || null,
    capacity: current.capacity,
    quantity: Number(current.quantity) || null,
    expiry_date: parseExpiry(current.expiry),
  })
  const show = (key: keyof ItemErrors) => (tried ? errors[key] : undefined)
  const inputClass = (invalid?: boolean, extra = '') => `${shop.input} ${v.input} ${invalid ? v.inputInvalid : ''} ${extra}`

  const mainLabel = editing && !isDraft ? c.saveChanges : c.publish
  const submitButton = (block: boolean) => (
    <button
      type="submit"
      className={`${shop.btn} ${shop.btnGold} ${block ? `${shop.btnLg} ${shop.btnBlock}` : ''}`}
      disabled={busy || ((!editing || isDraft) && !canPublish)}
      aria-busy={submitting}
    >
      {submitting ? progress ?? c.publishing : block ? mainLabel : editing && !isDraft ? c.saveChanges : c.publishShort}
    </button>
  )

  const draftButton =
    !editing || isDraft ? (
      <button
        type="button"
        className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
        onClick={() => save(true)}
        disabled={busy}
        aria-busy={savingDraft}
      >
        {savingDraft ? progress ?? c.savingDraft : editing ? c.saveDraftQuit : c.saveDraft}
      </button>
    ) : null

  return (
    <EditorShell
      title={editing ? (isDraft ? c.editDraftTitle : c.editTitle) : c.newTitle}
      closeHref={c.closeHref}
      pct={pct}
      headerHint={!editing || isDraft ? p.draftHint : null}
      headerAction={draftButton}
      onSubmit={(ev) => {
        ev.preventDefault()
        save(false)
      }}
      aside={
        <>
          <PreviewCard
            photoUrl={firstPhoto}
            title={previewTitle}
            spec={previewSpec}
            price={price !== null ? euros(price, locale) : null}
            badge={state?.label ?? null}
            badgeOk={state?.value === def.states[0]?.value}
            categoryBadge={def.label}
            where={current.allowHandDelivery ? sellerCity : null}
            fallback={
              <span className={shop.productMedia}>
                <ProductIcon category={category} />
              </span>
            }
          />
          <ReadyPanel checks={checks} pct={pct} />
          {submitButton(true)}
          <span className={`${v.hint} ${v.center}`}>{isDraft ? c.draftPublishHint : c.publishHint}</span>
        </>
      }
      mobileBar={<MobileBarContent title={previewTitle} pct={pct} button={submitButton(false)} />}
    >
      <div className={v.headRow}>
        <h1 className={v.h1}>{tiles ? p.pickTitle : c.editHeading}</h1>
        {tiles}
      </div>
      <ShippingNotice />
      <FormAlert message={error} />

      {/* 1. Le produit */}
      <Section n={1} title={def.heading} hint={def.hint}>
        <fieldset className={v.field}>
          <legend className={v.label}>{p.type}</legend>
          <div className={v.chipRow}>
            {def.types.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`${shop.chip} ${v.typeChip}`}
                aria-pressed={current.itemType === t.value}
                onClick={() => set('itemType', t.value)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <FieldError message={show('itemType')} />
        </fieldset>

        <div className={v.field}>
          <label htmlFor="item-title" className={v.label}>
            {p.title}
          </label>
          <input
            id="item-title"
            className={inputClass(!!show('title'))}
            value={current.title}
            maxLength={120}
            placeholder={def.titlePlaceholder}
            onChange={(e) => set('title', e.target.value)}
          />
          <FieldError message={show('title')} />
        </div>

        <div className={v.grid3}>
          {def.fields.map((f) => (
            <div key={f.key} className={v.field}>
              <label htmlFor={`item-${f.key}`} className={v.label}>
                {f.label}
                {!f.required && <small>{p.optional}</small>}
              </label>
              <input
                id={`item-${f.key}`}
                className={inputClass(!!show(f.key), f.mono ? v.mono : '')}
                value={current[f.key]}
                placeholder={f.placeholder}
                inputMode={f.key === 'year' ? 'numeric' : undefined}
                onChange={(e) => set(f.key, e.target.value)}
              />
              <FieldError message={show(f.key)} />
            </div>
          ))}
        </div>

        {def.compatibility && (
          <div className={v.field}>
            <label htmlFor="item-compatibility" className={v.label}>
              {p.compatibility}
              <small>{p.optional}</small>
            </label>
            <input
              id="item-compatibility"
              className={inputClass(!!show('compatibility'))}
              value={current.compatibility}
              placeholder={p.compatibilityPlaceholder}
              onChange={(e) => set('compatibility', e.target.value)}
            />
            <FieldError message={show('compatibility')} />
          </div>
        )}
      </Section>

      {/* 2. État */}
      <Section n={2} title={p.stateTitle} hint={p.stateHint}>
        <fieldset className={v.field}>
          <legend className="sr-only">{p.stateTitle}</legend>
          <div className={`${v.states} ${v.states3}`}>
            {def.states.map((s) => (
              <label key={s.value} className={v.stateCard}>
                <input
                  type="radio"
                  name="item-condition"
                  value={s.value}
                  checked={current.condition === s.value}
                  onChange={() => set('condition', s.value)}
                />
                <span className={v.stateBody}>
                  <span className={v.stateLabel}>{s.label}</span>
                  <span className={v.hint}>{s.definition}</span>
                </span>
              </label>
            ))}
          </div>
          <FieldError message={show('condition')} />
        </fieldset>

        {def.expiry && (
          <div className={`${v.field} ${v.narrowField}`}>
            <label htmlFor="item-expiry" className={v.label}>
              {p.expiry}
            </label>
            <input
              id="item-expiry"
              className={inputClass(!!show('expiry'), v.mono)}
              value={current.expiry}
              placeholder={p.expiryPlaceholder}
              inputMode="numeric"
              maxLength={7}
              onChange={(e) => set('expiry', e.target.value)}
            />
            <span className={v.hint}>{p.expiryHint}</span>
            <FieldError message={show('expiry')} />
          </div>
        )}

        {def.lastService && (
          <div className={`${v.field} ${v.narrowField}`}>
            <label htmlFor="item-last-service" className={v.label}>
              {p.lastService}
              <small>{p.optional}</small>
            </label>
            <input
              id="item-last-service"
              className={inputClass(!!show('lastService'))}
              value={current.lastService}
              placeholder={p.lastServicePlaceholder}
              onChange={(e) => set('lastService', e.target.value)}
            />
            <FieldError message={show('lastService')} />
          </div>
        )}
      </Section>

      {/* 3. Photos */}
      <Section n={3} title={p.photosTitle} side={c.photos.count(photoCount, MAX_PHOTOS)}>
        <PhotoGrid
          existing={keptPhotos}
          onRemoveExisting={(id) => setKeptPhotos((prev) => prev.filter((x) => x.id !== id))}
          files={files}
          onFilesChange={(next) => setFiles(next.slice(0, Math.max(0, MAX_PHOTOS - keptPhotos.length)))}
          max={MAX_PHOTOS}
          error={tried && photoCount === 0 && !savingDraft ? p.errors.photos : undefined}
        />
      </Section>

      {/* 4. Prix, quantité et remise */}
      <Section n={4} title={p.priceTitle}>
        <div className={v.priceRow}>
          <div className={`${v.field} ${v.priceField}`}>
            <label htmlFor="item-price" className={v.label}>
              {p.price}
            </label>
            <span className={v.priceBox}>
              <input
                id="item-price"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                className={inputClass(!!show('price'), v.priceInput)}
                value={Number.isFinite(current.price) ? current.price : ''}
                onChange={(e) => set('price', e.target.value === '' ? NaN : Number(e.target.value))}
              />
              <span className={v.priceUnit} aria-hidden="true">
                €
              </span>
            </span>
          </div>
          <div className={`${v.field} ${v.qtyField}`}>
            <label htmlFor="item-quantity" className={v.label}>
              {p.quantity}
            </label>
            <input
              id="item-quantity"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              className={inputClass(!!show('quantity'), v.qtyInput)}
              value={Number.isFinite(current.quantity) ? current.quantity : ''}
              onChange={(e) => set('quantity', e.target.value === '' ? NaN : Number(e.target.value))}
            />
          </div>
          <span className={`${v.hint} ${v.priceRowHint}`}>
            {Number(current.quantity) > 1 ? p.priceHintMany : p.priceHintOne}
          </span>
        </div>
        <FieldError message={show('price') ?? show('quantity')} />

        <div className={v.field}>
          <label htmlFor="item-description" className={v.label}>
            {p.description}
          </label>
          <textarea
            id="item-description"
            className={inputClass(!!show('description'), v.textarea)}
            value={current.description}
            maxLength={2000}
            placeholder={p.descriptionPlaceholder}
            aria-describedby="item-description-count"
            onChange={(e) => set('description', e.target.value)}
          />
          <span id="item-description-count" className={v.counter}>
            <span>{c.price.minChars}</span>
            <span>{c.price.counter(current.description.length)}</span>
          </span>
          <FieldError message={show('description')} />
        </div>

        <div className={v.optionGrid}>
          <label className={v.checkRow}>
            <input
              type="checkbox"
              checked={current.allowHandDelivery}
              onChange={(e) => set('allowHandDelivery', e.target.checked)}
            />
            <span>
              <b>{deliveryCopy.handDelivery}</b>
              <span className={v.hint}>{deliveryCopy.handDeliveryHint}</span>
            </span>
          </label>
          <label className={v.checkRow}>
            <input type="checkbox" checked={current.allowShipping} onChange={(e) => set('allowShipping', e.target.checked)} />
            <span>
              <b>{deliveryCopy.shipping}</b>
              <span className={v.hint}>{deliveryCopy.shippingHint}</span>
            </span>
          </label>
        </div>
        <FieldError message={deliveryOk ? undefined : deliveryCopy.required} />
      </Section>
    </EditorShell>
  )
}

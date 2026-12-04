'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@/i18n/navigation'
import { z } from 'zod'
import { uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { formatCalibre, listingStateLabels } from '@/lib/copy/listing'
import { euros } from '@/lib/copy/home'
import { CATEGORY_OPTIONS, GENDER_OPTIONS, vendreCopy as c } from '@/lib/copy/vendre'
import { DRAFT_STATUS } from '@/lib/copy/listing-statuses'
import shop from '@/components/shop/shop.module.css'
import v from '@/components/vendre/vendre.module.css'
import {
  EditorShell,
  FieldError,
  FormAlert,
  MobileBarContent,
  PhotoGrid,
  PreviewCard,
  ReadyPanel,
  Section,
  SegRadio,
  StateCards,
  readiness,
  toSize,
  useFirstPhoto,
} from '@/components/vendre/VendreParts'
import { CalibreSection, PriceSection } from '@/components/vendre/ListingSections'
import { deliveryCopy } from '@/lib/copy/produits'
import { publishDraftListing, updateUnitListing } from './actions'
import { track } from '@/lib/analytics'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

const editUnitSchema = z.object({
  brand: z.string().min(1).max(100),
  model: z.string().min(1).max(255),
  reference: z.string().max(100).optional(),
  gender: z.enum(['homme', 'femme', 'mixte', 'enfant']),
  category: z.enum(['vue', 'solaires', 'sport']),
  state: z.enum(['neuf_etiquette', 'neuf_sans_etiquette', 'tres_bon', 'bon']),
  colorFrame: z.string().max(100).optional(),
  colorLens: z.string().max(100).optional(),
  material: z.string().max(100).optional(),
  sizeLens: z.string().max(20).optional(),
  sizeBridge: z.string().max(20).optional(),
  sizeTemple: z.string().max(20).optional(),
  price: z.number().positive().max(999999.99),
  description: z.string().min(20).max(2000),
  allowHandDelivery: z.boolean(),
  /** Envoi possible (bloc 13). */
  allowShipping: z.boolean(),
  newPhotos: z.array(z.instanceof(File)).max(5).optional(),
})

/** Brouillon (bloc 9) : la description peut rester courte ou vide. */
const editUnitDraftSchema = editUnitSchema.extend({ description: z.string().max(2000) })

type EditUnitForm = z.infer<typeof editUnitSchema>

const MAX_PHOTOS = 5

interface ExistingPhoto {
  id: string
  photo_url: string
}

interface EditUnitListingFormProps {
  listing: { id: string; status: string; allow_shipping?: boolean | null }
  details: {
    brand: string | null
    model: string | null
    reference: string | null
    gender: EditUnitForm['gender']
    category: EditUnitForm['category']
    state: EditUnitForm['state']
    color_frame: string | null
    color_lens: string | null
    material: string | null
    size_lens: string | null
    size_bridge: string | null
    size_temple: string | null
    price: number | string
    allow_hand_delivery: boolean | null
    description: string | null
  }
  photos: ExistingPhoto[]
  sellerCity: string | null
}

export default function EditUnitListingForm({ listing, details, photos, sellerCity }: EditUnitListingFormProps) {
  const locale = useLocale() as AppLocale
  const router = useRouter()
  const isDraft = listing.status === DRAFT_STATUS
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [existingPhotos, setExistingPhotos] = useState(photos)
  const [tried, setTried] = useState(false)

  const form = useForm<EditUnitForm>({
    resolver: zodResolver(editUnitSchema),
    defaultValues: {
      brand: details.brand || '',
      model: details.model || '',
      reference: details.reference || '',
      gender: details.gender,
      category: details.category,
      state: details.state,
      colorFrame: details.color_frame || '',
      colorLens: details.color_lens || '',
      material: details.material || '',
      sizeLens: details.size_lens || '',
      sizeBridge: details.size_bridge || '',
      sizeTemple: details.size_temple || '',
      price: parseFloat(String(details.price)),
      allowHandDelivery: details.allow_hand_delivery || false,
      allowShipping: listing.allow_shipping || false,
      description: details.description || '',
      newPhotos: [],
    },
  })

  const values = form.watch()

  const removeExistingPhoto = (photoId: string) => {
    setExistingPhotos((prev) => prev.filter((p) => p.id !== photoId))
  }

  /** Enregistrement : même action qu'avant (updateUnitListing). */
  async function save(data: EditUnitForm) {
    let newPhotosUrls: { url: string; publicId: string }[] = []
    if (data.newPhotos && data.newPhotos.length > 0) {
      setProgress(c.uploadingPhotos)
      newPhotosUrls = await uploadMultipleFiles(data.newPhotos, 'opti-troc/listings')
    }
    setProgress(c.updating)
    const result = await updateUnitListing({
      listingId: listing.id,
      brand: data.brand,
      model: data.model,
      reference: data.reference || '',
      gender: data.gender,
      category: data.category,
      state: data.state,
      colorFrame: data.colorFrame,
      colorLens: data.colorLens,
      material: data.material,
      sizeLens: data.sizeLens,
      sizeBridge: data.sizeBridge,
      sizeTemple: data.sizeTemple,
      price: data.price,
      allowHandDelivery: data.allowHandDelivery,
      allowShipping: data.allowShipping,
      description: data.description,
      existingPhotoIds: existingPhotos.map((p) => p.id),
      newPhotosUrls,
    })
    if (!result.success) throw new Error(result.error)
  }

  const onSubmit = async (data: EditUnitForm) => {
    setIsSubmitting(true)
    setError(null)
    try {
      await save(data)
      if (isDraft) {
        // Brouillon publié : validation complète passée, puis draft -> active.
        setProgress(c.publishing)
        const published = await publishDraftListing(listing.id)
        if (!published.success) throw new Error(published.error)
        track('publish_listing', { category: 'monture' })
        router.push('/dashboard/listings')
      } else {
        router.push(`/dashboard/listings/${listing.id}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setIsSubmitting(false)
    }
  }

  // « Enregistrer et quitter » d'un brouillon : validation allégée.
  async function saveDraftAndQuit() {
    setError(null)
    form.clearErrors()
    const parsed = editUnitDraftSchema.safeParse(form.getValues())
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0] ?? '') as keyof EditUnitForm
        if (name) form.setError(name, { type: 'draft', message: issue.message })
      }
      setTried(true)
      setError(c.fixErrors)
      return
    }
    setSavingDraft(true)
    try {
      await save(parsed.data)
      router.push('/dashboard/listings?status=draft')
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setSavingDraft(false)
    }
  }

  // ---- Avancement et aperçu -------------------------------------------------
  const newPhotos = values.newPhotos ?? []
  const photoCount = existingPhotos.length + newPhotos.length
  const price = Number.isFinite(values.price) && values.price > 0 ? values.price : null
  const descLength = (values.description ?? '').length
  const checks = [
    { label: c.ready.model, ok: !!values.brand?.trim() && !!values.model?.trim() },
    { label: c.ready.calibre, ok: !!toSize(values.sizeLens) && !!toSize(values.sizeBridge) && !!toSize(values.sizeTemple) },
    { label: c.ready.state, ok: !!values.state },
    { label: c.ready.photo, ok: photoCount > 0 },
    { label: c.ready.price, ok: price !== null },
    { label: c.ready.description, ok: descLength >= 20 },
  ]
  const pct = readiness(checks)
  // Publier un brouillon : validation complète et au moins une photo.
  const deliveryOk = !!values.allowHandDelivery || !!values.allowShipping
  const canPublishDraft = editUnitSchema.safeParse(values).success && photoCount > 0 && deliveryOk
  const busy = isSubmitting || savingDraft
  const title = [values.brand, values.model].filter(Boolean).join(' ') || c.preview.untitled
  const firstPhoto = useFirstPhoto(existingPhotos, newPhotos)

  const e = form.formState.errors
  const show = tried || Object.keys(e).length > 0
  const f = c.fieldErrors
  const errs = {
    model: show && (e.brand || e.model) ? f.model : undefined,
    gender: show && e.gender ? f.gender : undefined,
    category: show && e.category ? f.category : undefined,
    state: show && e.state ? f.state : undefined,
    price: show && e.price ? f.price : undefined,
    description: show && e.description ? f.description : undefined,
    photos: show && e.newPhotos ? f.photos : undefined,
  }
  const inputClass = (invalid?: boolean) => `${shop.input} ${v.input} ${invalid ? v.inputInvalid : ''}`

  const mainLabel = isDraft ? c.publish : c.saveChanges
  const submitButton = (block: boolean) => (
    <button
      type="submit"
      className={`${shop.btn} ${shop.btnGold} ${block ? `${shop.btnLg} ${shop.btnBlock}` : ''}`}
      disabled={busy || (isDraft ? !canPublishDraft : !deliveryOk)}
      aria-busy={isSubmitting}
    >
      {isSubmitting ? progress ?? c.saving : block ? mainLabel : isDraft ? c.publishShort : c.saveChanges}
    </button>
  )

  return (
    <EditorShell
      title={isDraft ? c.editDraftTitle : c.editTitle}
      closeHref={c.closeHref}
      pct={pct}
      headerHint={isDraft ? c.draftHint : null}
      headerAction={
        isDraft ? (
          <button
            type="button"
            className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`}
            onClick={saveDraftAndQuit}
            disabled={busy}
            aria-busy={savingDraft}
          >
            {savingDraft ? progress ?? c.savingDraft : c.saveDraftQuit}
          </button>
        ) : null
      }
      onSubmit={(ev) => {
        setTried(true)
        return form.handleSubmit(onSubmit)(ev)
      }}
      aside={
        <>
          <PreviewCard
            photoUrl={firstPhoto}
            title={title}
            spec={formatCalibre(values.sizeLens, values.sizeBridge, values.sizeTemple)}
            price={price !== null ? euros(price, locale) : null}
            badge={values.state ? listingStateLabels[values.state] ?? null : null}
            badgeOk={values.state === 'neuf_etiquette' || values.state === 'neuf_sans_etiquette'}
            where={sellerCity}
          />
          <ReadyPanel checks={checks} pct={pct} />
          {submitButton(true)}
          {isDraft && <span className={`${v.hint} ${v.center}`}>{c.draftPublishHint}</span>}
        </>
      }
      mobileBar={<MobileBarContent title={title} pct={pct} button={submitButton(false)} />}
    >
      <div className={v.headRow}>
        <h1 className={v.h1}>{c.editHeading}</h1>
      </div>
      <FormAlert message={error} />

      {/* 1. Modèle (texte libre, comme avant) */}
      <Section n={1} title={c.model.title}>
        <div className={v.grid3}>
          <div className={v.field}>
            <label htmlFor="brand" className={v.label}>
              {c.model.brand}
            </label>
            <input id="brand" className={inputClass(!!errs.model)} placeholder={c.model.brandPlaceholder} {...form.register('brand')} />
          </div>
          <div className={v.field}>
            <label htmlFor="model" className={v.label}>
              {c.model.modelName}
            </label>
            <input id="model" className={inputClass(!!errs.model)} placeholder={c.model.modelPlaceholder} {...form.register('model')} />
          </div>
          <div className={v.field}>
            <label htmlFor="reference" className={v.label}>
              {c.model.reference}
              <small>{c.model.optional}</small>
            </label>
            <input id="reference" className={inputClass()} placeholder={c.model.referencePlaceholder} {...form.register('reference')} />
          </div>
        </div>
        <FieldError message={errs.model} />
        <div className={v.grid2}>
          <SegRadio
            name="category"
            legend={c.model.category}
            options={CATEGORY_OPTIONS}
            value={values.category}
            onChange={(val) => form.setValue('category', val, { shouldValidate: tried })}
            error={errs.category}
          />
          <SegRadio
            name="gender"
            legend={c.model.gender}
            options={GENDER_OPTIONS}
            value={values.gender}
            onChange={(val) => form.setValue('gender', val, { shouldValidate: tried })}
            error={errs.gender}
          />
        </div>
      </Section>

      <CalibreSection
        n={2}
        sizes={{ lens: values.sizeLens ?? '', bridge: values.sizeBridge ?? '', temple: values.sizeTemple ?? '' }}
        onSize={(key, x) => form.setValue(key, x)}
        colorFrame={form.register('colorFrame')}
        colorLens={form.register('colorLens')}
        material={form.register('material')}
      />

      <Section n={3} title={c.state.title} hint={c.state.hint}>
        <StateCards
          name="state"
          value={values.state}
          onChange={(val) => form.setValue('state', val, { shouldValidate: tried })}
          error={errs.state}
        />
      </Section>

      <Section n={4} title={c.photos.title} side={c.photos.count(photoCount, MAX_PHOTOS)}>
        <PhotoGrid
          existing={existingPhotos}
          onRemoveExisting={removeExistingPhoto}
          files={newPhotos}
          onFilesChange={(files) => form.setValue('newPhotos', files, { shouldValidate: tried })}
          max={MAX_PHOTOS}
          error={errs.photos}
        />
      </Section>

      <PriceSection
        n={5}
        priceLabel={c.price.price}
        descriptionLabel={c.price.description}
        descriptionPlaceholder={c.price.descriptionPlaceholder}
        price={form.register('price', { valueAsNumber: true })}
        description={form.register('description')}
        descLength={descLength}
        deliveryOptions={[
          { field: form.register('allowHandDelivery'), label: deliveryCopy.handDelivery, hint: deliveryCopy.handDeliveryHint },
          { field: form.register('allowShipping'), label: deliveryCopy.shipping, hint: deliveryCopy.shippingHint },
        ]}
        errors={{ price: errs.price, description: errs.description, delivery: deliveryOk ? undefined : deliveryCopy.required }}
      />
    </EditorShell>
  )
}

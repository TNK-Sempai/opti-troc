'use client'

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@/i18n/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  unitListingSchema,
  unitListingDraftSchema,
  type UnitListingForm,
} from '@/lib/validations/listing'
import { uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { formatCalibre, listingStateLabels } from '@/lib/copy/listing'
import { euros } from '@/lib/copy/home'
import { CATEGORY_OPTIONS, GENDER_OPTIONS, vendreCopy as c } from '@/lib/copy/vendre'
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
  ShippingNotice,
  StateCards,
  readiness,
  toSize,
  useFirstPhoto,
} from '@/components/vendre/VendreParts'
import { CatalogFound, CatalogSearch, type CatalogPick } from '@/components/vendre/CatalogSearch'
import { CalibreSection, PriceSection } from '@/components/vendre/ListingSections'
import { createUnitListing } from './actions'
import { deliveryCopy } from '@/lib/copy/produits'
import { track } from '@/lib/analytics'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

interface UnitListingFormProps {
  /** Bascule « Une monture / Un lot ». */
  typeSwitch: ReactNode
  /** Ville réelle du vendeur, pour l'aperçu. */
  sellerCity: string | null
}

interface ReferenceRow {
  id: string
  reference: string
  size_lens: string | null
  size_bridge: string | null
  size_temple: string | null
}

const NO_ERRORS: Partial<Record<string, string>> = {}

/** Messages en français par champ ; la validation reste celle du schéma. */
function fieldMessages(errors: FieldErrors<UnitListingForm>) {
  const f = c.fieldErrors
  return {
    model: errors.customBrand || errors.customModel || errors.brandId || errors.modelId ? f.model : undefined,
    gender: errors.gender ? f.gender : undefined,
    category: errors.category ? f.category : undefined,
    state: errors.state ? f.state : undefined,
    price: errors.price ? f.price : undefined,
    description: errors.description ? f.description : undefined,
    photos: errors.photos ? f.photos : undefined,
  }
}

export default function UnitListingForm({ typeSwitch, sellerCity }: UnitListingFormProps) {
  const locale = useLocale() as AppLocale
  const router = useRouter()
  const supabase = createClient()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)

  const [references, setReferences] = useState<ReferenceRow[]>([])
  const [useManualEntry, setUseManualEntry] = useState(false)
  const [pick, setPick] = useState<CatalogPick | null>(null)
  const [triedPublish, setTriedPublish] = useState(false)

  const form = useForm<UnitListingForm>({
    resolver: zodResolver(unitListingSchema),
    defaultValues: {
      allowHandDelivery: true,
      allowShipping: false,
      sizeLens: '',
      sizeBridge: '',
      sizeTemple: '',
      description: '',
      photos: [],
    },
  })

  const values = form.watch()
  const modelId = values.modelId
  const referenceId = values.referenceId

  const loadReferences = useCallback(async (id: string) => {
    const { data } = await supabase
      .from('product_references')
      .select('*')
      .eq('model_id', id)
      .eq('is_active', true)
      .order('reference')
    setReferences((data as ReferenceRow[]) || [])
  }, [supabase])

  // Références du modèle choisi (calibres connus), comme l'ancien formulaire.
  useEffect(() => {
    if (modelId && !useManualEntry) {
      loadReferences(modelId)
    } else {
      setReferences([])
    }
  }, [modelId, useManualEntry, loadReferences])

  // Auto-remplir depuis une référence (logique existante).
  useEffect(() => {
    if (!referenceId) return
    let cancelled = false
    ;(async () => {
      const { data } = await supabase.from('product_references').select('*').eq('id', referenceId).single()
      if (data && !cancelled) {
        form.setValue('colorFrame', data.color_frame || '')
        form.setValue('colorLens', data.color_lens || '')
        form.setValue('material', data.material_frame || '')
        form.setValue('sizeLens', data.size_lens || '')
        form.setValue('sizeBridge', data.size_bridge || '')
        form.setValue('sizeTemple', data.size_temple || '')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [referenceId, supabase, form])

  function choosePick(p: CatalogPick) {
    setPick(p)
    setUseManualEntry(false)
    form.setValue('customBrand', undefined)
    form.setValue('customModel', undefined)
    form.setValue('customReference', undefined)
    form.setValue('brandId', p.brandId, { shouldValidate: triedPublish })
    form.setValue('modelId', p.modelId, { shouldValidate: triedPublish })
    form.setValue('referenceId', p.referenceId ?? undefined)
    // Genre et catégorie du modèle choisi (valeurs du catalogue).
    const g = GENDER_OPTIONS.find((o) => o.value === p.gender)?.value
    const cat = CATEGORY_OPTIONS.find((o) => o.value === p.category)?.value
    if (g) form.setValue('gender', g, { shouldValidate: triedPublish })
    if (cat) form.setValue('category', cat, { shouldValidate: triedPublish })
  }

  function clearPick() {
    setPick(null)
    form.setValue('brandId', undefined)
    form.setValue('modelId', undefined)
    form.setValue('referenceId', undefined)
  }

  function startManual(query: string) {
    clearPick()
    setUseManualEntry(true)
    // Proposition à partir de la saisie : premier mot pour la marque, la suite pour le modèle.
    const [first, ...rest] = query.split(/\s+/).filter(Boolean)
    form.setValue('customBrand', first || undefined)
    form.setValue('customModel', rest.join(' ') || undefined)
  }

  // Noms à envoyer : mêmes lectures qu'avant (catalogue) ou saisie libre.
  async function resolveNames(data: Pick<UnitListingForm, 'brandId' | 'modelId' | 'referenceId' | 'customBrand' | 'customModel' | 'customReference'>) {
    let brandName = data.customBrand || ''
    let modelName = data.customModel || ''
    let referenceName = data.customReference || ''

    if (!useManualEntry && data.brandId && data.modelId) {
      const { data: brandData } = await supabase.from('brands').select('name').eq('id', data.brandId).single()
      const { data: modelData } = await supabase.from('models').select('name').eq('id', data.modelId).single()
      brandName = brandData?.name || ''
      modelName = modelData?.name || ''
      if (data.referenceId) {
        const { data: refData } = await supabase.from('product_references').select('reference').eq('id', data.referenceId).single()
        referenceName = refData?.reference || ''
      }
    }
    return { brandName, modelName, referenceName }
  }

  const onSubmit = async (data: UnitListingForm) => {
    setIsSubmitting(true)
    setError(null)

    try {
      // 1. Upload photos
      setProgress(c.uploadingPhotos)
      const photosUrls = await uploadMultipleFiles(data.photos, 'opti-troc/listings')

      // 2. Récupérer les noms
      const { brandName, modelName, referenceName } = await resolveNames(data)

      // 3. Créer l'annonce
      setProgress(c.creating)
      const result = await createUnitListing({
        brand: brandName,
        model: modelName,
        reference: referenceName,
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
        photosUrls,
      })

      if (!result.success) {
        throw new Error(result.error)
      }

      track('publish_listing', { category: 'monture' })
      router.push('/dashboard/listings')
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setIsSubmitting(false)
    }
  }

  // Brouillon : validation allégée (schéma brouillon), statut draft, sans alerte.
  async function saveDraft() {
    setError(null)
    form.clearErrors()
    const parsed = unitListingDraftSchema.safeParse(form.getValues())
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0] ?? '') as keyof UnitListingForm
        if (name) form.setError(name, { type: 'draft', message: issue.message })
      }
      setError(c.fixErrors)
      return
    }
    const data = parsed.data
    setSavingDraft(true)
    try {
      let photosUrls: { url: string; publicId: string }[] = []
      if (data.photos.length > 0) {
        setProgress(c.uploadingPhotos)
        photosUrls = await uploadMultipleFiles(data.photos, 'opti-troc/listings')
      }
      const { brandName, modelName, referenceName } = await resolveNames(data)
      setProgress(c.savingDraft)
      const result = await createUnitListing(
        {
          brand: brandName,
          model: modelName,
          reference: referenceName,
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
          photosUrls,
        },
        { asDraft: true }
      )
      if (!result.success) throw new Error(result.error)
      router.push('/dashboard/listings?status=draft')
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setSavingDraft(false)
    }
  }

  // ---- Avancement et aperçu -------------------------------------------------
  const modelIdentified = useManualEntry
    ? !!values.customBrand?.trim() && !!values.customModel?.trim()
    : !!values.brandId && !!values.modelId
  const calibreComplete = !!toSize(values.sizeLens) && !!toSize(values.sizeBridge) && !!toSize(values.sizeTemple)
  const price = Number.isFinite(values.price) && values.price > 0 ? values.price : null
  const descLength = (values.description ?? '').length
  const photos = values.photos ?? []

  const checks = [
    { label: c.ready.model, ok: modelIdentified },
    { label: c.ready.calibre, ok: calibreComplete },
    { label: c.ready.state, ok: !!values.state },
    { label: c.ready.photo, ok: photos.length > 0 },
    { label: c.ready.price, ok: price !== null },
    { label: c.ready.description, ok: descLength >= 20 },
  ]
  const pct = readiness(checks)
  // Publier : la validation actuelle doit passer (et le modèle être connu).
  const deliveryOk = !!values.allowHandDelivery || !!values.allowShipping
  const canPublish = modelIdentified && deliveryOk && unitListingSchema.safeParse(values).success
  const busy = isSubmitting || savingDraft

  const title = pick
    ? `${pick.brandName} ${pick.modelName}`
    : [values.customBrand, values.customModel].filter(Boolean).join(' ') || c.preview.untitled
  const firstPhoto = useFirstPhoto([], photos)

  const errs = triedPublish || Object.keys(form.formState.errors).length > 0 ? fieldMessages(form.formState.errors) : NO_ERRORS

  const inputClass = (invalid?: boolean, extra = '') => `${shop.input} ${v.input} ${invalid ? v.inputInvalid : ''} ${extra}`

  const publishButton = (block: boolean) => (
    <button
      type="submit"
      className={`${shop.btn} ${shop.btnGold} ${block ? `${shop.btnLg} ${shop.btnBlock}` : ''}`}
      disabled={!canPublish || busy}
      aria-busy={isSubmitting}
    >
      {isSubmitting ? progress ?? c.publishing : block ? c.publish : c.publishShort}
    </button>
  )

  return (
    <EditorShell
      title={c.newTitle}
      closeHref={c.closeHref}
      pct={pct}
      headerHint={c.draftHint}
      headerAction={
        <button type="button" className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`} onClick={saveDraft} disabled={busy} aria-busy={savingDraft}>
          {savingDraft ? progress ?? c.savingDraft : c.saveDraft}
        </button>
      }
      onSubmit={(e) => {
        setTriedPublish(true)
        return form.handleSubmit(onSubmit)(e)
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
          {publishButton(true)}
          <span className={`${v.hint} ${v.center}`}>{c.publishHint}</span>
        </>
      }
      mobileBar={<MobileBarContent title={title} pct={pct} button={publishButton(false)} />}
    >
      <div className={v.headRow}>
        <h1 className={v.h1}>{c.unitHeading}</h1>
        {typeSwitch}
      </div>
      <ShippingNotice />
      <FormAlert message={error} />

      {/* 1. Modèle */}
      <Section n={1} title={c.model.title} hint={c.model.hint}>
        {pick ? (
          <CatalogFound pick={pick} onChange={clearPick} />
        ) : useManualEntry ? (
          <div className={v.manual}>
            <div className={v.manualHead}>
              <b>{c.model.manualTitle}</b>
              <button
                type="button"
                className={v.textBtn}
                onClick={() => {
                  setUseManualEntry(false)
                  form.setValue('customBrand', undefined)
                  form.setValue('customModel', undefined)
                  form.setValue('customReference', undefined)
                }}
              >
                {c.model.backToCatalog}
              </button>
            </div>
            <div className={v.grid3}>
              <div className={v.field}>
                <label htmlFor="customBrand" className={v.label}>
                  {c.model.brand}
                </label>
                <input id="customBrand" className={inputClass(!!errs.model)} placeholder={c.model.brandPlaceholder} {...form.register('customBrand')} />
              </div>
              <div className={v.field}>
                <label htmlFor="customModel" className={v.label}>
                  {c.model.modelName}
                </label>
                <input id="customModel" className={inputClass(!!errs.model)} placeholder={c.model.modelPlaceholder} {...form.register('customModel')} />
              </div>
              <div className={v.field}>
                <label htmlFor="customReference" className={v.label}>
                  {c.model.reference}
                  <small>{c.model.optional}</small>
                </label>
                <input id="customReference" className={inputClass()} placeholder={c.model.referencePlaceholder} {...form.register('customReference')} />
              </div>
            </div>
          </div>
        ) : (
          <CatalogSearch onPick={choosePick} onFree={startManual} invalid={!!errs.model} />
        )}
        <FieldError message={errs.model} />

        <div className={v.grid2}>
          <SegRadio
            name="category"
            legend={c.model.category}
            options={CATEGORY_OPTIONS}
            value={values.category}
            onChange={(val) => form.setValue('category', val, { shouldValidate: triedPublish })}
            error={errs.category}
          />
          <SegRadio
            name="gender"
            legend={c.model.gender}
            options={GENDER_OPTIONS}
            value={values.gender}
            onChange={(val) => form.setValue('gender', val, { shouldValidate: triedPublish })}
            error={errs.gender}
          />
        </div>
      </Section>

      {/* 2. Calibre */}
      <CalibreSection
        n={2}
        sizes={{ lens: values.sizeLens ?? '', bridge: values.sizeBridge ?? '', temple: values.sizeTemple ?? '' }}
        onSize={(key, x) => form.setValue(key, x)}
        known={references}
        colorFrame={form.register('colorFrame')}
        colorLens={form.register('colorLens')}
        material={form.register('material')}
      />

      {/* 3. État */}
      <Section n={3} title={c.state.title} hint={c.state.hint}>
        <StateCards
          name="state"
          value={values.state}
          onChange={(val) => form.setValue('state', val, { shouldValidate: triedPublish })}
          error={errs.state}
        />
      </Section>

      {/* 4. Photos */}
      <Section n={4} title={c.photos.title} side={c.photos.count(photos.length, 5)}>
        <PhotoGrid
          files={photos}
          onFilesChange={(files) => form.setValue('photos', files, { shouldValidate: triedPublish })}
          max={5}
          error={errs.photos}
        />
      </Section>

      {/* 5. Prix et description */}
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

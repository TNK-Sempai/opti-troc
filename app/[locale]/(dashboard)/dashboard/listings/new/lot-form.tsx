'use client'

import { useState, type ReactNode } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@/i18n/navigation'
import { lotListingSchema, lotListingDraftSchema, type LotListingForm } from '@/lib/validations/listing'
import { uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { euros } from '@/lib/copy/home'
import { vendreCopy as c } from '@/lib/copy/vendre'
import shop from '@/components/shop/shop.module.css'
import v from '@/components/vendre/vendre.module.css'
import {
  EditorShell,
  FormAlert,
  MobileBarContent,
  PhotoGrid,
  PreviewCard,
  ReadyPanel,
  Section,
  ShippingNotice,
  readiness,
  useFirstPhoto,
} from '@/components/vendre/VendreParts'
import { LotItemsSection, PriceSection, lotPreview } from '@/components/vendre/ListingSections'
import { createLotListing } from './actions'
import { deliveryCopy } from '@/lib/copy/produits'
import { track } from '@/lib/analytics'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

interface LotListingFormProps {
  typeSwitch: ReactNode
  sellerCity: string | null
}

const EMPTY_ITEM = { brand: '', model: '', reference: '', state: 'neuf_etiquette' as const, quantity: 1 }

export default function LotListingForm({ typeSwitch, sellerCity }: LotListingFormProps) {
  const locale = useLocale() as AppLocale
  const router = useRouter()

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [tried, setTried] = useState(false)

  const form = useForm<LotListingForm>({
    resolver: zodResolver(lotListingSchema),
    defaultValues: {
      allowPartialSale: false,
      allowHandDelivery: true,
      allowShipping: false,
      description: '',
      photos: [],
      items: [{ ...EMPTY_ITEM }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  const values = form.watch()

  const onSubmit = async (data: LotListingForm) => {
    setIsSubmitting(true)
    setError(null)

    try {
      // 1. Upload photos
      setProgress(c.uploadingPhotos)
      const photosUrls = await uploadMultipleFiles(data.photos, 'opti-troc/listings')

      // 2. Créer l'annonce
      setProgress(c.creatingLot)
      const result = await createLotListing({
        totalPrice: data.totalPrice,
        allowPartialSale: data.allowPartialSale,
        allowHandDelivery: data.allowHandDelivery,
        allowShipping: data.allowShipping,
        description: data.description,
        items: data.items,
        photosUrls,
      })

      if (!result.success) {
        throw new Error(result.error)
      }

      track('publish_listing', { category: 'lot' })
      router.push('/dashboard/listings')
    } catch (err) {
      setError(err instanceof Error ? err.message : c.error)
      setProgress(null)
      setIsSubmitting(false)
    }
  }

  // Brouillon : au moins un article complet et le prix total (contraintes de la base).
  async function saveDraft() {
    setError(null)
    form.clearErrors()
    const parsed = lotListingDraftSchema.safeParse(form.getValues())
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0] ?? '') as keyof LotListingForm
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
      setProgress(c.savingDraft)
      const result = await createLotListing(
        {
          totalPrice: data.totalPrice,
          allowPartialSale: data.allowPartialSale,
          allowHandDelivery: data.allowHandDelivery,
          allowShipping: data.allowShipping,
          description: data.description,
          items: data.items,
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
  const items = values.items ?? []
  const itemsComplete =
    items.length > 0 && items.every((i) => i.brand?.trim() && i.model?.trim() && i.state && Number(i.quantity) > 0)
  const price = Number.isFinite(values.totalPrice) && values.totalPrice > 0 ? values.totalPrice : null
  const descLength = (values.description ?? '').length
  const photos = values.photos ?? []
  const checks = [
    { label: c.ready.items, ok: !!itemsComplete },
    { label: c.ready.photo, ok: photos.length > 0 },
    { label: c.ready.price, ok: price !== null },
    { label: c.ready.description, ok: descLength >= 20 },
  ]
  const pct = readiness(checks)
  const deliveryOk = !!values.allowHandDelivery || !!values.allowShipping
  const canPublish = deliveryOk && lotListingSchema.safeParse(values).success
  const busy = isSubmitting || savingDraft
  const preview = lotPreview(items)
  const firstPhoto = useFirstPhoto([], photos)

  const e = form.formState.errors
  const showErrors = tried || Object.keys(e).length > 0
  const f = c.fieldErrors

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
      headerHint={c.draftLotHint}
      headerAction={
        <button type="button" className={`${shop.btn} ${shop.btnSm} ${shop.btnLine}`} onClick={saveDraft} disabled={busy} aria-busy={savingDraft}>
          {savingDraft ? progress ?? c.savingDraft : c.saveDraft}
        </button>
      }
      onSubmit={(ev) => {
        setTried(true)
        return form.handleSubmit(onSubmit)(ev)
      }}
      aside={
        <>
          <PreviewCard
            photoUrl={firstPhoto}
            title={preview.title}
            spec={preview.spec}
            price={price !== null ? euros(price, locale) : null}
            badge={preview.badge}
            where={sellerCity}
          />
          <ReadyPanel checks={checks} pct={pct} />
          {publishButton(true)}
          <span className={`${v.hint} ${v.center}`}>{c.publishHint}</span>
        </>
      }
      mobileBar={<MobileBarContent title={preview.title} pct={pct} button={publishButton(false)} />}
    >
      <div className={v.headRow}>
        <h1 className={v.h1}>{c.lotHeading}</h1>
        {typeSwitch}
      </div>
      <ShippingNotice />
      <FormAlert message={error} />

      <LotItemsSection
        n={1}
        count={fields.map((x) => x.id)}
        fieldsFor={(i) => ({
          brand: form.register(`items.${i}.brand`),
          model: form.register(`items.${i}.model`),
          reference: form.register(`items.${i}.reference`),
          quantity: form.register(`items.${i}.quantity`, { valueAsNumber: true }),
        })}
        stateOf={(i) => values.items?.[i]?.state}
        onState={(i, val) => form.setValue(`items.${i}.state`, val)}
        onAdd={() => append({ ...EMPTY_ITEM })}
        onRemove={(i) => remove(i)}
        invalidItems={fields.map((_, i) => showErrors && !!e.items?.[i])}
        error={showErrors && e.items ? f.items : undefined}
      />

      <PriceSection
        n={2}
        priceLabel={c.lot.totalPrice}
        descriptionLabel={c.lot.description}
        descriptionPlaceholder={c.lot.descriptionPlaceholder}
        price={form.register('totalPrice', { valueAsNumber: true })}
        description={form.register('description')}
        descLength={descLength}
        option={form.register('allowPartialSale')}
        optionLabel={c.lot.partialSale}
        optionHint={c.lot.partialSaleHint}
        deliveryOptions={[
          { field: form.register('allowHandDelivery'), label: deliveryCopy.handDelivery, hint: deliveryCopy.handDeliveryHint },
          { field: form.register('allowShipping'), label: deliveryCopy.shipping, hint: deliveryCopy.shippingHint },
        ]}
        errors={{
          price: showErrors && e.totalPrice ? f.price : undefined,
          description: showErrors && e.description ? f.description : undefined,
          delivery: deliveryOk ? undefined : deliveryCopy.required,
        }}
      />

      <Section n={3} title={c.lot.photosTitle} side={c.photos.count(photos.length, 10)}>
        <PhotoGrid
          files={photos}
          onFilesChange={(files) => form.setValue('photos', files, { shouldValidate: tried })}
          max={10}
          error={showErrors && e.photos ? f.lotPhotos : undefined}
        />
      </Section>
    </EditorShell>
  )
}

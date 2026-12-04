'use client'

import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from '@/i18n/navigation'
import { z } from 'zod'
import { uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { euros } from '@/lib/copy/home'
import { vendreCopy as c } from '@/lib/copy/vendre'
import { DRAFT_STATUS } from '@/lib/copy/listing-statuses'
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
  readiness,
  useFirstPhoto,
} from '@/components/vendre/VendreParts'
import { LotItemsSection, PriceSection, lotPreview } from '@/components/vendre/ListingSections'
import { publishDraftListing, updateLotListing } from './actions'
import { deliveryCopy } from '@/lib/copy/produits'
import { track } from '@/lib/analytics'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

const editLotSchema = z.object({
  totalPrice: z.number().positive().max(999999.99),
  description: z.string().min(20).max(2000),
  allowPartialSale: z.boolean(),
  /** Remise en main propre et envoi possible (bloc 13). */
  allowHandDelivery: z.boolean(),
  allowShipping: z.boolean(),
  items: z.array(
    z.object({
      id: z.string().optional(), // ID existant pour mise à jour
      brand: z.string().min(1).max(100),
      model: z.string().min(1).max(255),
      reference: z.string().max(100).optional(),
      state: z.enum(['neuf_etiquette', 'neuf_sans_etiquette', 'tres_bon', 'bon']),
      quantity: z.number().int().positive(),
    })
  ).min(1),
  newPhotos: z.array(z.instanceof(File)).max(10).optional(),
})

/** Brouillon (bloc 9) : la description peut rester courte ou vide. */
const editLotDraftSchema = editLotSchema.extend({ description: z.string().max(2000) })

type EditLotForm = z.infer<typeof editLotSchema>
type LotState = EditLotForm['items'][number]['state']

const MAX_PHOTOS = 10
const EMPTY_ITEM = { brand: '', model: '', reference: '', state: 'neuf_etiquette' as const, quantity: 1 }

interface EditLotListingFormProps {
  listing: { id: string; status: string; allow_shipping?: boolean | null }
  details: {
    total_price: number | string
    allow_partial_sale: boolean | null
    allow_hand_delivery?: boolean | null
    description: string | null
  }
  items: { id: string; brand: string; model: string; reference: string | null; state: LotState; quantity: number }[]
  photos: { id: string; photo_url: string }[]
  sellerCity: string | null
}

export default function EditLotListingForm({ listing, details, items, photos, sellerCity }: EditLotListingFormProps) {
  const locale = useLocale() as AppLocale
  const router = useRouter()
  const isDraft = listing.status === DRAFT_STATUS
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [existingPhotos, setExistingPhotos] = useState(photos)
  const [tried, setTried] = useState(false)

  const form = useForm<EditLotForm>({
    resolver: zodResolver(editLotSchema),
    defaultValues: {
      totalPrice: parseFloat(String(details.total_price)),
      allowPartialSale: details.allow_partial_sale || false,
      allowHandDelivery: details.allow_hand_delivery || false,
      allowShipping: listing.allow_shipping || false,
      description: details.description || '',
      items: items.map((item) => ({
        id: item.id,
        brand: item.brand,
        model: item.model,
        reference: item.reference || '',
        state: item.state,
        quantity: item.quantity,
      })),
      newPhotos: [],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'items',
  })

  const values = form.watch()

  /** Enregistrement : même action qu'avant (updateLotListing). */
  async function save(data: EditLotForm) {
    let newPhotosUrls: { url: string; publicId: string }[] = []
    if (data.newPhotos && data.newPhotos.length > 0) {
      setProgress(c.uploadingPhotos)
      newPhotosUrls = await uploadMultipleFiles(data.newPhotos, 'opti-troc/listings')
    }
    setProgress(c.updating)
    const result = await updateLotListing({
      listingId: listing.id,
      totalPrice: data.totalPrice,
      allowPartialSale: data.allowPartialSale,
      allowHandDelivery: data.allowHandDelivery,
      allowShipping: data.allowShipping,
      description: data.description,
      items: data.items,
      existingPhotoIds: existingPhotos.map((p) => p.id),
      newPhotosUrls,
    })
    if (!result.success) throw new Error(result.error)
  }

  const onSubmit = async (data: EditLotForm) => {
    setIsSubmitting(true)
    setError(null)
    try {
      await save(data)
      if (isDraft) {
        setProgress(c.publishing)
        const published = await publishDraftListing(listing.id)
        if (!published.success) throw new Error(published.error)
        track('publish_listing', { category: 'lot' })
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

  async function saveDraftAndQuit() {
    setError(null)
    form.clearErrors()
    const parsed = editLotDraftSchema.safeParse(form.getValues())
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0] ?? '') as keyof EditLotForm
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
  const list = values.items ?? []
  const newPhotos = values.newPhotos ?? []
  const photoCount = existingPhotos.length + newPhotos.length
  const itemsComplete =
    list.length > 0 && list.every((i) => i.brand?.trim() && i.model?.trim() && i.state && Number(i.quantity) > 0)
  const price = Number.isFinite(values.totalPrice) && values.totalPrice > 0 ? values.totalPrice : null
  const descLength = (values.description ?? '').length
  const checks = [
    { label: c.ready.items, ok: !!itemsComplete },
    { label: c.ready.photo, ok: photoCount > 0 },
    { label: c.ready.price, ok: price !== null },
    { label: c.ready.description, ok: descLength >= 20 },
  ]
  const pct = readiness(checks)
  const deliveryOk = !!values.allowHandDelivery || !!values.allowShipping
  const canPublishDraft = editLotSchema.safeParse(values).success && photoCount > 0 && deliveryOk
  const busy = isSubmitting || savingDraft
  const preview = lotPreview(list)
  const firstPhoto = useFirstPhoto(existingPhotos, newPhotos)

  const e = form.formState.errors
  const show = tried || Object.keys(e).length > 0
  const f = c.fieldErrors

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
      headerHint={isDraft ? c.draftLotHint : null}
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
            title={preview.title}
            spec={preview.spec}
            price={price !== null ? euros(price, locale) : null}
            badge={preview.badge}
            where={sellerCity}
          />
          <ReadyPanel checks={checks} pct={pct} />
          {submitButton(true)}
          {isDraft && <span className={`${v.hint} ${v.center}`}>{c.draftPublishHint}</span>}
        </>
      }
      mobileBar={<MobileBarContent title={preview.title} pct={pct} button={submitButton(false)} />}
    >
      <div className={v.headRow}>
        <h1 className={v.h1}>{c.editHeading}</h1>
      </div>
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
        invalidItems={fields.map((_, i) => show && !!e.items?.[i])}
        error={show && e.items ? f.items : undefined}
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
          price: show && e.totalPrice ? f.price : undefined,
          description: show && e.description ? f.description : undefined,
          delivery: deliveryOk ? undefined : deliveryCopy.required,
        }}
      />

      <Section n={3} title={c.lot.photosTitle} side={c.photos.count(photoCount, MAX_PHOTOS)}>
        <PhotoGrid
          existing={existingPhotos}
          onRemoveExisting={(id) => setExistingPhotos((prev) => prev.filter((p) => p.id !== id))}
          files={newPhotos}
          onFilesChange={(files) => form.setValue('newPhotos', files, { shouldValidate: tried })}
          max={MAX_PHOTOS}
          error={show && e.newPhotos ? f.lotPhotos : undefined}
        />
      </Section>
    </EditorShell>
  )
}

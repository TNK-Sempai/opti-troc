'use client'

import { useState } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Image from 'next/image'
import { OpeningHoursInput } from '@/components/ui/opening-hours-input'
import { AuthFileDrop } from '@/components/auth/AuthFileDrop'
import { FormError } from '@/components/auth/AuthParts'
import { EspaceIcon } from '@/components/espace/EspaceParts'
import { editableProfileSchema, type EditableProfileValues } from '@/lib/validations/profile'
import { uploadFileToCloudinary, uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { companyIdByCountry, onboardingCountries } from '@/lib/copy/auth'
import { mailto, profileCopy } from '@/lib/copy/espace'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import e from '@/components/espace/espace.module.css'
import { updateProfile } from './actions'

interface OpeningHour {
  day: string
  hours: string
}

export type ProfileFormSection = 'entreprise' | 'boutique'

interface ProfileFormProps {
  profile: {
    civility?: string | null
    first_name?: string | null
    last_name?: string | null
    phone?: string | null
    company_name?: string | null
    company_number?: string | null
    shop_address?: string | null
    city?: string | null
    postal_code?: string | null
    country?: string | null
    vat_number?: string | null
    opening_hours?: unknown
    profile_photo_url?: string | null
    shop_photos?: unknown
  }
  email: string
  /** Panneau visible ; les deux restent montés pour garder la saisie. */
  section: ProfileFormSection | null
  /** Une erreur dans l'autre panneau : on l'affiche. */
  onShowSection: (section: ProfileFormSection) => void
}

const MAX_SHOP_PHOTOS = 3
const { company: cc, shop: sc } = profileCopy

const COMPANY_FIELDS = ['civility', 'firstName', 'lastName', 'phone'] as const

function toOpeningHours(value: unknown): OpeningHour[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item): item is OpeningHour =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as OpeningHour).day === 'string' &&
      typeof (item as OpeningHour).hours === 'string'
  )
}

function toPhotoUrls(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

export function ProfileForm({ profile, email, section, onShowSection }: ProfileFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Images déjà enregistrées (URLs Cloudinary) vs nouveaux fichiers à uploader.
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState(profile.profile_photo_url ?? '')
  const [newLogo, setNewLogo] = useState<File[]>([])
  const [currentShopPhotos, setCurrentShopPhotos] = useState<string[]>(toPhotoUrls(profile.shop_photos))
  const [newShopPhotos, setNewShopPhotos] = useState<File[]>([])

  const form = useForm<EditableProfileValues>({
    resolver: zodResolver(editableProfileSchema),
    defaultValues: {
      civility: (profile.civility as 'mr' | 'mrs') ?? undefined,
      firstName: profile.first_name ?? '',
      lastName: profile.last_name ?? '',
      phone: profile.phone ?? '',
      shopAddress: profile.shop_address ?? '',
      city: profile.city ?? '',
      postalCode: profile.postal_code ?? '',
      country: (profile.country as EditableProfileValues['country']) ?? undefined,
      openingHours: toOpeningHours(profile.opening_hours),
      profilePhotoUrl: profile.profile_photo_url ?? '',
      shopPhotos: toPhotoUrls(profile.shop_photos),
    },
  })
  const errors = form.formState.errors
  const civility = form.watch('civility')
  const country = form.watch('country')

  const totalShopPhotos = currentShopPhotos.length + newShopPhotos.length

  const onSubmit = async (data: EditableProfileValues) => {
    setIsSubmitting(true)
    setError(null)
    setSuccess(false)

    try {
      if (totalShopPhotos > MAX_SHOP_PHOTOS) {
        throw new Error(profileCopy.maxPhotosError(MAX_SHOP_PHOTOS))
      }

      // 1. Nouveau logo si l'utilisateur en a déposé un, sinon on garde l'existant.
      let photoUrl = currentPhotoUrl
      if (newLogo[0]) {
        setProgress(profileCopy.uploadLogo)
        const uploaded = await uploadFileToCloudinary(newLogo[0], 'opti-troc/profile')
        photoUrl = uploaded.url
      }

      // 2. Photos de boutique conservées + nouvelles.
      let shopPhotoUrls = [...currentShopPhotos]
      if (newShopPhotos.length > 0) {
        setProgress(profileCopy.uploadPhotos(newShopPhotos.length))
        const uploaded = await uploadMultipleFiles(newShopPhotos, 'opti-troc/shop')
        shopPhotoUrls = [...shopPhotoUrls, ...uploaded.map((r) => r.url)]
      }

      setProgress(profileCopy.saving)
      const result = await updateProfile({
        ...data,
        profilePhotoUrl: photoUrl,
        shopPhotos: shopPhotoUrls,
      })

      if (!result.success) {
        throw new Error(result.error)
      }

      // Les nouveaux fichiers sont désormais des URLs enregistrées.
      setCurrentPhotoUrl(photoUrl)
      setCurrentShopPhotos(shopPhotoUrls)
      setNewLogo([])
      setNewShopPhotos([])
      form.reset({ ...data, profilePhotoUrl: photoUrl, shopPhotos: shopPhotoUrls })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : profileCopy.error)
    } finally {
      setProgress(null)
      setIsSubmitting(false)
    }
  }

  // Erreur dans le panneau masqué : on bascule dessus pour la montrer.
  const onInvalid = (errs: FieldErrors<EditableProfileValues>) => {
    const inCompany = COMPANY_FIELDS.some((f) => errs[f])
    onShowSection(inCompany ? 'entreprise' : 'boutique')
  }

  const inputClass = (invalid: boolean, extra = '') =>
    `${shop.input} ${e.input} ${invalid ? e.inputInvalid : ''} ${extra}`.trim()
  const describe = (invalid: boolean, id: string) => ({
    'aria-invalid': invalid ? true : undefined,
    'aria-describedby': invalid ? id : undefined,
  })

  const companyId = (profile.country && companyIdByCountry[profile.country as keyof typeof companyIdByCountry]) || null
  const companyName = profile.company_name || cc.empty
  const vat = profile.vat_number || cc.empty
  const requestHref = mailto(cc.mailSubject, cc.mailBody(companyName, vat))

  const feedback = (
    <>
      {error && (
        <p className={a.alert} role="alert">
          <EspaceIcon name="alert" small />
          {error}
        </p>
      )}
      {success && (
        <p className={a.notice} role="status">
          {profileCopy.saved}
        </p>
      )}
    </>
  )

  const saveButton = (
    <div className={e.formEnd}>
      <button type="submit" className={`${shop.btn} ${shop.btnGold}`} disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting ? progress ?? profileCopy.saving : profileCopy.save}
      </button>
    </div>
  )

  return (
    <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} noValidate hidden={section === null}>
      {/* Entreprise et contact */}
      <section
        className={`${shop.panel} ${e.formPanel}`}
        hidden={section !== 'entreprise'}
        aria-labelledby="profile-company-title"
      >
        <h2 id="profile-company-title" className={e.h3}>
          {cc.title}
        </h2>

        <fieldset className={a.field} aria-describedby={errors.civility ? 'civility-error' : undefined}>
          <legend className={a.label}>{cc.civility}</legend>
          <div className={`${a.seg} ${a.afterLegend}`}>
            {cc.civilities.map((option) => (
              <label key={option.value} className={a.segOption}>
                <input
                  type="radio"
                  name="civility"
                  value={option.value}
                  checked={civility === option.value}
                  onChange={() =>
                    form.setValue('civility', option.value, { shouldDirty: true, shouldValidate: !!errors.civility })
                  }
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <FormError id="civility-error" message={errors.civility?.message} />
        </fieldset>

        <div className={e.grid2}>
          <div className={a.field}>
            <label htmlFor="firstName" className={a.label}>
              {cc.firstName}
            </label>
            <input
              id="firstName"
              className={inputClass(!!errors.firstName)}
              autoComplete="given-name"
              placeholder={cc.firstNamePlaceholder}
              {...describe(!!errors.firstName, 'firstName-error')}
              {...form.register('firstName')}
            />
            <FormError id="firstName-error" message={errors.firstName?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="lastName" className={a.label}>
              {cc.lastName}
            </label>
            <input
              id="lastName"
              className={inputClass(!!errors.lastName)}
              autoComplete="family-name"
              placeholder={cc.lastNamePlaceholder}
              {...describe(!!errors.lastName, 'lastName-error')}
              {...form.register('lastName')}
            />
            <FormError id="lastName-error" message={errors.lastName?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="phone" className={a.label}>
              {cc.phone}
            </label>
            <input
              id="phone"
              type="tel"
              className={inputClass(!!errors.phone)}
              autoComplete="tel"
              placeholder="+32 2 123 45 67"
              {...describe(!!errors.phone, 'phone-error')}
              {...form.register('phone')}
            />
            <FormError id="phone-error" message={errors.phone?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="email" className={a.label}>
              {cc.email}
              <span className={e.labelNote}>{cc.emailNote}</span>
            </label>
            <input
              id="email"
              type="email"
              className={inputClass(false, e.inputLocked)}
              value={email}
              readOnly
              disabled
              aria-describedby="email-hint"
            />
            <span id="email-hint" className={e.hint}>
              {cc.emailHint}
            </span>
          </div>
        </div>

        {/* Données vérifiées : lecture seule, jamais envoyées au serveur. */}
        <dl className={e.locked}>
          <div>
            <dt>{cc.companyName}</dt>
            <dd>{companyName}</dd>
          </div>
          <div>
            <dt>{companyId?.label ?? cc.companyNumber}</dt>
            <dd className={e.mono}>{profile.company_number || cc.empty}</dd>
          </div>
          <div>
            <dt>{cc.vat}</dt>
            <dd className={e.mono}>{vat}</dd>
          </div>
        </dl>
        <p className={e.lockedNote}>
          {cc.locked} <a href={requestHref}>{cc.requestChange}</a>
        </p>

        {section === 'entreprise' && feedback}
        {saveButton}
      </section>

      {/* Boutique */}
      <section
        className={`${shop.panel} ${e.formPanel}`}
        hidden={section !== 'boutique'}
        aria-labelledby="profile-shop-title"
      >
        <h2 id="profile-shop-title" className={e.h3}>
          {sc.title}
        </h2>

        <div className={a.field}>
          <label htmlFor="shopAddress" className={a.label}>
            {sc.address}
          </label>
          <input
            id="shopAddress"
            className={inputClass(!!errors.shopAddress)}
            autoComplete="street-address"
            placeholder={sc.addressPlaceholder}
            {...describe(!!errors.shopAddress, 'shopAddress-error')}
            {...form.register('shopAddress')}
          />
          <FormError id="shopAddress-error" message={errors.shopAddress?.message} />
        </div>

        <div className={e.gridZip}>
          <div className={a.field}>
            <label htmlFor="postalCode" className={a.label}>
              {sc.postalCode}
            </label>
            <input
              id="postalCode"
              className={inputClass(!!errors.postalCode, e.inputMono)}
              autoComplete="postal-code"
              placeholder="1000"
              {...describe(!!errors.postalCode, 'postalCode-error')}
              {...form.register('postalCode')}
            />
            <FormError id="postalCode-error" message={errors.postalCode?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="city" className={a.label}>
              {sc.city}
            </label>
            <input
              id="city"
              className={inputClass(!!errors.city)}
              autoComplete="address-level2"
              placeholder={sc.cityPlaceholder}
              {...describe(!!errors.city, 'city-error')}
              {...form.register('city')}
            />
            <FormError id="city-error" message={errors.city?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="country" className={a.label}>
              {sc.country}
            </label>
            <select
              id="country"
              className={`${shop.select} ${e.input} ${errors.country ? e.inputInvalid : ''}`}
              value={country ?? ''}
              onChange={(ev) =>
                form.setValue('country', ev.target.value as EditableProfileValues['country'], {
                  shouldDirty: true,
                  shouldValidate: !!errors.country,
                })
              }
              {...describe(!!errors.country, 'country-error')}
            >
              <option value="" disabled>
                {sc.countryPlaceholder}
              </option>
              {onboardingCountries.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <FormError id="country-error" message={errors.country?.message} />
          </div>
        </div>

        <div className={a.field}>
          <span className={a.label}>{sc.hours}</span>
          <span className={e.hint}>{sc.hoursHint}</span>
          <OpeningHoursInput
            value={form.watch('openingHours') || []}
            onChange={(hours) => form.setValue('openingHours', hours, { shouldDirty: true })}
          />
        </div>

        <div className={a.field}>
          <span className={a.label}>{sc.logo}</span>
          <span className={e.hint}>{sc.logoHint}</span>
          {currentPhotoUrl && newLogo.length === 0 && (
            <div className={e.logoRow}>
              <span className={e.logoThumb}>
                <Image src={currentPhotoUrl} alt="" fill sizes="48px" />
              </span>
              <span className={`${e.hint} ${e.grow}`}>
                {sc.logoCurrent}
              </span>
              <button
                type="button"
                className={e.iconBtn}
                onClick={() => setCurrentPhotoUrl('')}
                aria-label={sc.logoRemove}
              >
                <EspaceIcon name="close" small />
              </button>
            </div>
          )}
          <AuthFileDrop
            accept="image/*"
            value={newLogo}
            onFilesChange={setNewLogo}
            title={sc.logoDrop}
            hint={sc.dropHint}
            label={sc.logo}
          />
        </div>

        <div className={a.field}>
          <span className={a.label}>{sc.photos}</span>
          <span className={e.hint}>{sc.photosHint(totalShopPhotos, MAX_SHOP_PHOTOS)}</span>
          {currentShopPhotos.length > 0 && (
            <ul className={e.photos}>
              {currentShopPhotos.map((url, index) => (
                <li key={url} className={e.photo}>
                  <Image src={url} alt={sc.photoAlt(index + 1)} fill sizes="(max-width: 700px) 50vw, 190px" />
                  <button
                    type="button"
                    className={e.photoRemove}
                    onClick={() => setCurrentShopPhotos((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={sc.photoRemove(index + 1)}
                  >
                    <EspaceIcon name="close" small />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(totalShopPhotos < MAX_SHOP_PHOTOS || newShopPhotos.length > 0) && (
            <AuthFileDrop
              accept="image/*"
              multiple
              value={newShopPhotos}
              onFilesChange={setNewShopPhotos}
              title={sc.photosDrop}
              hint={sc.dropHint}
              label={sc.photos}
            />
          )}
          {totalShopPhotos > MAX_SHOP_PHOTOS && <FormError message={sc.photosTooMany(MAX_SHOP_PHOTOS)} />}
        </div>

        {section === 'boutique' && feedback}
        {saveButton}
      </section>
    </form>
  )
}

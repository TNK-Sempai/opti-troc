'use client'

import { useEffect, useMemo, useState } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useRouter } from '@/i18n/navigation'
import { OpeningHoursInput } from '@/components/ui/opening-hours-input'
import {
  onboardingCompanySchema,
  onboardingShopSchema,
  type OnboardingCompanyForm,
  type OnboardingShopForm,
} from '@/lib/validations/auth'
import { uploadFileToCloudinary, uploadMultipleFiles } from '@/lib/cloudinary/client-upload'
import { uploadOfficialDocument } from '@/lib/cloudinary/private-upload'
import { newEventId, track } from '@/lib/analytics'
import { useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { useErrorText } from '@/i18n/use-error-text'
import { AlertBox, AuthIcon, FormError, SignupShell } from '@/components/auth/AuthParts'
import { AuthFileDrop } from '@/components/auth/AuthFileDrop'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import { completeOnboarding } from './actions'

/**
 * Étape 2 + case obligatoire avant l'envoi du dossier. Étendu ici plutôt
 * que dans lib/validations/auth.ts ; completeOnboarding revérifie la valeur.
 */
const onboardingShopWithTermsSchema = onboardingShopSchema.extend({
  acceptedTerms: z.literal(true, {
    errorMap: () => ({ message: 'termsRequired' }),
  }),
})

type OnboardingShopWithTermsForm = z.infer<typeof onboardingShopWithTermsSchema>

/**
 * Champs société de l'étape 1, validés avant d'afficher l'écran du
 * justificatif. Le schéma est le même : l'étape 1 est seulement affichée en
 * deux écrans (société, puis justificatif).
 */
const COMPANY_FIELDS = ['companyName', 'country', 'companyNumber', 'vatNumber', 'phone'] as const

type CountryCode = OnboardingCompanyForm['country']

export function OnboardingForm() {
  const router = useRouter()
  const { authCommon, onboardingCopy: c, onboardingCountries } = useCopy('auth')
  const companyIdByCountry = useCopy('auth').companyIdByCountry as Record<
    CountryCode,
    { label: string; placeholder: string; vatPlaceholder: string; document: string }
  >
  const t = useTranslations('auth')
  const errorText = useErrorText()
  const [currentStep, setCurrentStep] = useState(1)
  const [companyScreen, setCompanyScreen] = useState<'company' | 'document'>('company')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    step1: {} as OnboardingCompanyForm,
    step2: {} as OnboardingShopForm,
  })

  const step1Form = useForm<OnboardingCompanyForm>({
    resolver: zodResolver(onboardingCompanySchema),
    defaultValues: formData.step1,
  })

  const step2Form = useForm<OnboardingShopWithTermsForm>({
    resolver: zodResolver(onboardingShopWithTermsSchema),
    defaultValues: formData.step2,
  })

  const handleNextStep = async (data: any) => {
    setFormData((prev) => ({
      ...prev,
      [`step${currentStep}`]: data,
    }))
    setCurrentStep((prev) => prev + 1)
  }

  const handlePrevStep = () => {
    setCurrentStep((prev) => prev - 1)
  }

  /** Écran société : on ne passe au justificatif que si ses champs sont valides. */
  const goToDocument = async () => {
    const valid = await step1Form.trigger([...COMPANY_FIELDS])
    if (valid) setCompanyScreen('document')
  }

  /** Si un champ société est refusé à l'envoi de l'étape 1, on y revient. */
  const onStep1Invalid = (errors: FieldErrors<OnboardingCompanyForm>) => {
    if (COMPANY_FIELDS.some((field) => errors[field])) setCompanyScreen('company')
  }

  const handleFinalSubmit = async (data: OnboardingShopWithTermsForm) => {
    setIsSubmitting(true)
    setError(null)

    try {
      // 1. Upload document officiel
      setError(c.progress.document)
      // Envoi signé, fichier privé (bloc 12) : aucune URL publique.
      const officialDocument = await uploadOfficialDocument(formData.step1.officialDocument)

      // 2. Upload logo
      setError(c.progress.logo)
      const logoUrl = await uploadFileToCloudinary(
        data.logo,
        'opti-troc/pending-validation/profile'
      )

      // 3. Upload photos boutique (optionnel)
      let shopPhotosUrls: string[] = []
      if (data.shopPhotos && data.shopPhotos.length > 0) {
        setError(t('onboardingCopy.progress.photos', { count: data.shopPhotos.length }))
        const uploadResults = await uploadMultipleFiles(
          data.shopPhotos,
          'opti-troc/pending-validation/shop'
        )
        shopPhotosUrls = uploadResults.map(result => result.url)
      }

      // 4. Préparer les données
      setError(c.progress.finishing)
      const onboardingData = {
        companyName: formData.step1.companyName,
        country: formData.step1.country,
        companyNumber: formData.step1.companyNumber,
        vatNumber: formData.step1.vatNumber,
        phone: formData.step1.phone,
        officialDocument,
        shopAddress: data.shopAddress,
        city: data.city,
        postalCode: data.postalCode,
        openingHours: data.openingHours,
        logoUrl: logoUrl.url,
        shopPhotosUrls: shopPhotosUrls,
        acceptedTerms: data.acceptedTerms,
      }

      // 5. Appeler la Server Action (même event_id pour generate_lead et Lead)
      const eventId = newEventId()
      const result = await completeOnboarding(onboardingData, eventId)

      if (!result.success) {
        throw new Error(result.error)
      }

      // 6. Mesure (si consentement) : dossier envoyé.
      track('generate_lead', {}, eventId)

      // 7. Dossier envoyé : attente de la validation admin (le paiement
      // vient après la validation).
      router.push('/onboarding/pending')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'generic')
    } finally {
      setIsSubmitting(false)
    }
  }

  const e1 = step1Form.formState.errors
  const e2 = step2Form.formState.errors
  const country = step1Form.watch('country')
  const countryIds = country ? companyIdByCountry[country] : null
  const inputClass = (invalid: boolean, mono = false) =>
    `${shop.input} ${a.input} ${mono ? a.inputMono : ''} ${invalid ? a.inputInvalid : ''}`
  const describe = (invalid: boolean, id: string) => ({
    'aria-invalid': invalid ? true : undefined,
    'aria-describedby': invalid ? id : undefined,
  })

  // Pendant l'envoi, `error` porte le message de progression : affiché dans le bouton.
  const errorBox = error && !isSubmitting ? <AlertBox>{errorText(error)}</AlertBox> : null

  /* Étape 1, écran société */
  if (currentStep === 1 && companyScreen === 'company') {
    return (
      <SignupShell step={2} title={c.company.title}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            goToDocument()
          }}
          className={a.form}
          noValidate
        >
          {errorBox}
          <div className={a.field}>
            <label htmlFor="companyName" className={a.label}>
              {c.company.companyName}
            </label>
            <input
              id="companyName"
              className={inputClass(!!e1.companyName)}
              placeholder={c.company.companyNamePlaceholder}
              autoComplete="organization"
              {...describe(!!e1.companyName, 'companyName-error')}
              {...step1Form.register('companyName')}
            />
            <FormError id="companyName-error" message={e1.companyName?.message} />
          </div>

          {/* Mêmes valeurs qu'avant (FR, BE, NL, LU), posées par setValue comme
              l'ancien Select : tant que rien n'est choisi, la valeur reste undefined. */}
          <fieldset className={a.field} aria-describedby={e1.country ? 'country-error' : undefined}>
            <legend className={a.label}>{c.company.country}</legend>
            <div className={`${a.seg} ${a.segFull} ${a.afterLegend}`}>
              {onboardingCountries.map((option) => (
                <label key={option.value} className={a.segOption}>
                  <input
                    type="radio"
                    name="country"
                    value={option.value}
                    checked={country === option.value}
                    onChange={() => step1Form.setValue('country', option.value as CountryCode, { shouldValidate: !!e1.country })}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
            <FormError id="country-error" message={e1.country?.message} />
          </fieldset>

          <div className={a.row2}>
            <div className={a.field}>
              <label htmlFor="companyNumber" className={a.label}>
                {countryIds?.label ?? c.company.companyNumber}
              </label>
              <input
                id="companyNumber"
                className={inputClass(!!e1.companyNumber, true)}
                placeholder={countryIds?.placeholder ?? c.company.companyNumberPlaceholder}
                {...describe(!!e1.companyNumber, 'companyNumber-error')}
                {...step1Form.register('companyNumber')}
              />
              <FormError id="companyNumber-error" message={e1.companyNumber?.message} />
            </div>
            <div className={a.field}>
              <label htmlFor="vatNumber" className={a.label}>
                {c.company.vatNumber}
              </label>
              <input
                id="vatNumber"
                className={inputClass(!!e1.vatNumber, true)}
                placeholder={countryIds?.vatPlaceholder ?? c.company.vatPlaceholder}
                {...describe(!!e1.vatNumber, 'vatNumber-error')}
                {...step1Form.register('vatNumber')}
              />
              <FormError id="vatNumber-error" message={e1.vatNumber?.message} />
            </div>
          </div>

          <div className={a.field}>
            <label htmlFor="phone" className={a.label}>
              {c.company.phone}
            </label>
            <input
              id="phone"
              type="tel"
              className={inputClass(!!e1.phone)}
              placeholder={c.company.phonePlaceholder}
              autoComplete="tel"
              {...describe(!!e1.phone, 'phone-error')}
              {...step1Form.register('phone')}
            />
            <FormError id="phone-error" message={e1.phone?.message} />
          </div>

          <div className={`${a.actions} ${a.actionsEnd}`}>
            <button type="submit" className={`${shop.btn} ${shop.btnGold}`}>
              {authCommon.next}
              <AuthIcon name="chevronRight" small />
            </button>
          </div>
        </form>
      </SignupShell>
    )
  }

  /* Étape 1, écran justificatif */
  if (currentStep === 1) {
    const officialDocument = step1Form.watch('officialDocument')
    return (
      <SignupShell step={3} title={c.document.title}>
        <form onSubmit={step1Form.handleSubmit(handleNextStep, onStep1Invalid)} className={a.form} noValidate>
          {errorBox}
          <p className={`${a.lead} ${a.leadFlush}`}>
            {t('onboardingCopy.document.intro', { document: countryIds?.document ?? c.document.defaultDocument })}
          </p>
          <AuthFileDrop
            accept=".pdf,image/*"
            label={c.document.title}
            title={c.document.drop}
            hint={c.document.dropHint}
            value={officialDocument ? [officialDocument] : []}
            onFilesChange={(files) => {
              if (files[0]) {
                step1Form.setValue('officialDocument', files[0], { shouldValidate: !!e1.officialDocument })
              }
            }}
            error={e1.officialDocument?.message}
          />
          <div className={a.actions}>
            <button type="button" className={`${shop.btn} ${shop.btnLine}`} onClick={() => setCompanyScreen('company')}>
              <AuthIcon name="chevronLeft" small />
              {authCommon.back}
            </button>
            <button type="submit" className={`${shop.btn} ${shop.btnGold}`}>
              {authCommon.next}
              <AuthIcon name="chevronRight" small />
            </button>
          </div>
        </form>
      </SignupShell>
    )
  }

  /* Étape 2 : boutique */
  const logo = step2Form.watch('logo')
  const shopPhotos = step2Form.watch('shopPhotos') || []
  return (
    <SignupShell step={4} title={c.shop.title}>
      <form onSubmit={step2Form.handleSubmit(handleFinalSubmit)} className={a.form} noValidate>
        {errorBox}
        <div className={a.field}>
          <label htmlFor="shopAddress" className={a.label}>
            {c.shop.address}
          </label>
          <input
            id="shopAddress"
            className={inputClass(!!e2.shopAddress)}
            placeholder={c.shop.addressPlaceholder}
            autoComplete="street-address"
            {...describe(!!e2.shopAddress, 'shopAddress-error')}
            {...step2Form.register('shopAddress')}
          />
          <FormError id="shopAddress-error" message={e2.shopAddress?.message} />
        </div>

        <div className={a.rowZip}>
          <div className={a.field}>
            <label htmlFor="postalCode" className={a.label}>
              {c.shop.postalCode}
            </label>
            <input
              id="postalCode"
              className={inputClass(!!e2.postalCode, true)}
              placeholder={c.shop.postalCodePlaceholder}
              autoComplete="postal-code"
              {...describe(!!e2.postalCode, 'postalCode-error')}
              {...step2Form.register('postalCode')}
            />
            <FormError id="postalCode-error" message={e2.postalCode?.message} />
          </div>
          <div className={a.field}>
            <label htmlFor="city" className={a.label}>
              {c.shop.city}
            </label>
            <input
              id="city"
              className={inputClass(!!e2.city)}
              placeholder={c.shop.cityPlaceholder}
              autoComplete="address-level2"
              {...describe(!!e2.city, 'city-error')}
              {...step2Form.register('city')}
            />
            <FormError id="city-error" message={e2.city?.message} />
          </div>
        </div>

        <div className={a.field}>
          <span className={a.label} id="logo-label">
            {c.shop.logo}
          </span>
          <div className={a.logoRow}>
            <LogoPreview file={logo} />
            <label className={`${shop.btn} ${shop.btnLine} ${shop.btnSm} ${a.logoPick}`}>
              {logo ? c.shop.logoChange : c.shop.logoChoose}
              <input
                type="file"
                accept="image/*"
                aria-labelledby="logo-label"
                aria-invalid={e2.logo ? true : undefined}
                aria-describedby={e2.logo ? 'logo-hint logo-error' : 'logo-hint'}
                onChange={(e) => {
                  // Même filtre que l'ancien champ : 5 Mo au plus, premier fichier.
                  const file = Array.from(e.target.files ?? []).filter((f) => f.size <= 5000000)[0]
                  if (file) step2Form.setValue('logo', file, { shouldValidate: !!e2.logo })
                }}
              />
            </label>
            <span id="logo-hint" className={a.hint}>
              {c.shop.logoHint}
            </span>
          </div>
          <FormError id="logo-error" message={e2.logo?.message} />
        </div>

        <details className={a.optional}>
          <summary>
            {c.shop.optional}
            <AuthIcon name="chevronRight" small />
          </summary>
          <div className={a.optionalBody}>
            <div className={a.field}>
              <span className={a.label}>{c.shop.hours}</span>
              <span className={a.hint}>{c.shop.hoursHint}</span>
              <OpeningHoursInput
                value={step2Form.watch('openingHours') || []}
                onChange={(hours) => step2Form.setValue('openingHours', hours)}
              />
            </div>
            <div className={a.field}>
              <span className={a.label}>{c.shop.photos}</span>
              <span className={a.hint}>{c.shop.photosHint}</span>
              <AuthFileDrop
                accept="image/*"
                multiple
                label={c.shop.photos}
                title={c.shop.photosDrop}
                value={shopPhotos}
                onFilesChange={(files) => {
                  step2Form.setValue('shopPhotos', files)
                }}
                error={e2.shopPhotos?.message}
              />
            </div>
          </div>
        </details>

        <div className={a.field}>
          <label className={a.checkBox}>
            <input
              type="checkbox"
              className={a.check}
              checked={step2Form.watch('acceptedTerms') === true}
              aria-invalid={e2.acceptedTerms ? true : undefined}
              aria-describedby={e2.acceptedTerms ? 'acceptedTerms-error' : undefined}
              // Le type du champ est `true` (z.literal) : la valeur
              // false est volontairement stockée pour que zod la refuse.
              onChange={(e) =>
                step2Form.setValue('acceptedTerms', (e.target.checked === true) as true, {
                  shouldValidate: true,
                })
              }
            />
            <span>
              {c.shop.terms.before}
              <Link href="/legal/cgv" target="_blank" rel="noopener noreferrer" className={shop.link}>
                {c.shop.terms.link}
              </Link>
              {c.shop.terms.after}
            </span>
          </label>
          <FormError id="acceptedTerms-error" message={e2.acceptedTerms?.message} />
        </div>

        <div className={a.actions}>
          <button
            type="button"
            className={`${shop.btn} ${shop.btnLine}`}
            onClick={() => {
              setCompanyScreen('document')
              handlePrevStep()
            }}
            disabled={isSubmitting}
          >
            <AuthIcon name="chevronLeft" small />
            {authCommon.back}
          </button>
          <button type="submit" className={`${shop.btn} ${shop.btnGold}`} disabled={isSubmitting} aria-live="polite">
            {isSubmitting ? error || c.shop.submitting : c.shop.submit}
          </button>
        </div>
      </form>
    </SignupShell>
  )
}

function LogoPreview({ file }: { file: File | undefined }) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])
  return (
    <span className={a.logoPreview}>
      {url ? (
        // Aperçu local (blob:), next/image ne s'applique pas.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" />
      ) : (
        <AuthIcon name="image" />
      )}
    </span>
  )
}

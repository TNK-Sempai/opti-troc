'use client'

import { useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { Link } from '@/i18n/navigation'
import {
  ANNUAL_PRICE_EUROS,
  ANNUAL_PRICE_PER_MONTH_EUROS,
  ANNUAL_SAVING_EUROS,
  EARLY_BIRD_FEE_EUROS,
  LAUNCH_FREE_PLACES,
  MONTHLY_PRICE_EUROS,
  formatEuros,
  formatPercent,
  normalizePromoCode,
} from '@/lib/pricing'
import { euros, formatNumber } from '@/lib/format'
import { useCopy } from '@/i18n/use-copy'
import { useTranslations } from 'next-intl'
import { AlertBox, AuthIcon, AuthLogo, authRootClass } from '@/components/auth/AuthParts'
import shop from '@/components/shop/shop.module.css'
import a from '@/components/auth/auth.module.css'
import { PURCHASE_EVENT_ID_KEY, newEventId } from '@/lib/analytics'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

type PlanId = 'early_bird' | 'annuel' | 'mensuel'

/**
 * Erreur du checkout ou de la vérification du code : code stable renvoyé par
 * la route (errors.checkout.<CODE>), avec le délai d'attente après un 429.
 */
interface CheckoutError {
  code: string
  retryAfter?: number
}

/** Code d'erreur lu dans la réponse d'une route Stripe, sinon le repli donné. */
function readCheckoutError(data: unknown, fallback: string): CheckoutError {
  const body = (data ?? {}) as { code?: unknown; retryAfter?: unknown }
  return {
    code: typeof body.code === 'string' ? body.code : fallback,
    retryAfter: typeof body.retryAfter === 'number' ? body.retryAfter : undefined,
  }
}

/** Code validé par /api/stripe/validate-promo (aperçu, rien n'est réservé). */
interface AppliedPromo {
  code: string
  percentOff: number
  /** Prix de la première année en euros, deux décimales (ex. "116.10"). */
  firstYearPrice: string
}

/** Codes après lesquels l'état de l'offre affiché n'est plus juste. */
const OFFER_REFRESH_CODES = new Set([
  'OFFER_FULL',
  'EARLY_BIRD_ALREADY_USED',
  'VAT_ALREADY_USED',
  'FREE_GONE',
])

interface PlanSelectionClientProps {
  /** État calculé côté serveur (lib/launch-offer.ts). */
  offer: { available: boolean; placesLeft: number; feeWaived: boolean; freeLeft: number }
  /** Date du prélèvement de 129 euros (jour 90), jj/mm/aaaa. */
  chargeDateLabel: string
  /** Dossier validé par l'équipe : pastille dans l'en-tête. */
  validated: boolean
}

export function PlanSelectionClient({ offer, chargeDateLabel, validated }: PlanSelectionClientProps) {
  const locale = useLocale() as AppLocale
  const { plansCopy: c } = useCopy('auth')
  const { vatMention } = useCopy('common')
  const t = useTranslations('auth')
  const tErr = useTranslations('errors.checkout')
  const tErrAny = tErr as unknown as (key: string, values?: Record<string, string | number>) => string
  const checkoutErrorText = ({ code, retryAfter }: CheckoutError) => {
    const known = tErr.has(code as Parameters<typeof tErr.has>[0])
    return tErrAny(known ? code : 'SESSION_FALLBACK', {
      seconds: retryAfter ?? 0,
      free: LAUNCH_FREE_PLACES,
      fee: formatNumber(EARLY_BIRD_FEE_EUROS, locale),
    })
  }
  const price = (amount: number) => euros(amount, locale)
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [error, setError] = useState<CheckoutError | null>(null)
  const router = useRouter()

  // Code promo (formule annuelle uniquement)
  const [promoOpen, setPromoOpen] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [promoApplied, setPromoApplied] = useState<AppliedPromo | null>(null)
  const [promoError, setPromoError] = useState<CheckoutError | null>(null)
  const [promoLoading, setPromoLoading] = useState(false)

  async function handleApplyPromo() {
    const code = normalizePromoCode(promoInput)
    if (!code || promoLoading) return

    setPromoLoading(true)
    setPromoError(null)

    try {
      const res = await fetch('/api/stripe/validate-promo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      })
      const data = await res.json().catch(() => null)

      if (res.ok && data?.valid === true) {
        setPromoApplied({
          code,
          percentOff: Number(data.percentOff),
          firstYearPrice: String(data.firstYearPrice),
        })
      } else {
        setPromoApplied(null)
        // Un seul message pour tous les refus, sauf le délai d'attente (429).
        setPromoError(res.status === 429 ? readCheckoutError(data, 'PROMO_INVALID') : { code: 'PROMO_INVALID' })
      }
    } catch {
      setPromoApplied(null)
      setPromoError({ code: 'PROMO_INVALID' })
    } finally {
      setPromoLoading(false)
    }
  }

  function handleRemovePromo() {
    setPromoApplied(null)
    setPromoInput('')
    setPromoError(null)
  }

  async function handleSelectPlan(planId: string) {
    // Garde en plus du `disabled` des boutons : ferme la fenêtre entre le clic
    // et le re-rendu qui les désactive. Une session Stripe créée en double est
    // un paiement en double.
    if (loadingPlan !== null) return

    setLoadingPlan(planId)
    setError(null)

    try {
      // Même event_id pour purchase (navigateur, au retour) et Subscribe
      // (webhook Stripe) : gardé dans l'onglet le temps du paiement.
      const eventId = newEventId()
      try {
        window.sessionStorage.setItem(PURCHASE_EVENT_ID_KEY, eventId)
      } catch {
        // Stockage indisponible : purchase aura un autre event_id.
      }

      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan: planId,
          // Le serveur refuse (FREE_GONE) si la gratuité affichée n'est plus
          // disponible, plutôt que de facturer 3 euros sans prévenir.
          expectFeeWaived: planId === 'early_bird' && offer.feeWaived,
          // Code envoyé uniquement avec l'annuel, et seulement s'il a été validé.
          ...(planId === 'annuel' && promoApplied ? { promoCode: promoApplied.code } : {}),
          eventId,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        const failure = readCheckoutError(data, 'SESSION_FALLBACK')
        const code = failure.code
        // L'offre a changé (gratuité ou places épuisées, TVA déjà utilisée) :
        // on relit l'état côté serveur pour mettre à jour la carte.
        if (code && OFFER_REFRESH_CODES.has(code)) {
          router.refresh()
        }
        // Code refusé au moment de la réservation : on retire l'aperçu.
        if (code === 'PROMO_INVALID') {
          setPromoApplied(null)
        }
        console.error('[PlanSelection] Session de paiement refusée', { plan: planId, code })
        setError(failure)
        setLoadingPlan(null)
        return
      }

      if (data.url) {
        // URL externe (checkout.stripe.com) : navigation hors app, le router
        // Next ne gère que les routes internes.
        window.location.href = data.url
      }
    } catch (err) {
      console.error('[PlanSelection] Échec création session de paiement', {
        plan: planId,
        message: err instanceof Error ? err.message : String(err),
      })
      setError({ code: 'SESSION_FALLBACK' })
      setLoadingPlan(null)
    }
  }

  const visiblePlans: PlanId[] = offer.available ? ['early_bird', 'annuel', 'mensuel'] : ['annuel', 'mensuel']
  const [selected, setSelected] = useState<PlanId>(offer.available ? 'early_bird' : 'annuel')
  // L'offre peut disparaître après un rafraîchissement (places épuisées) :
  // on retombe alors sur l'annuel.
  const current: PlanId = visiblePlans.includes(selected) ? selected : 'annuel'
  const isDisabled = loadingPlan !== null
  const isFree = offer.feeWaived

  const plans: Record<PlanId, { name: string; desc: string; amount: number; per: string; after: string }> = {
    early_bird: {
      name: c.launch.name,
      desc: t(isFree ? 'plansCopy.launch.descFree' : 'plansCopy.launch.descPaid', { fee: price(EARLY_BIRD_FEE_EUROS) }),
      amount: isFree ? 0 : EARLY_BIRD_FEE_EUROS,
      per: c.launch.per,
      after: t('plansCopy.launch.after', { annual: price(ANNUAL_PRICE_EUROS), date: chargeDateLabel }),
    },
    annuel: {
      name: c.annual.name,
      desc: t('plansCopy.annual.desc', { perMonth: price(ANNUAL_PRICE_PER_MONTH_EUROS), saving: price(ANNUAL_SAVING_EUROS) }),
      amount: promoApplied ? Number(promoApplied.firstYearPrice) : ANNUAL_PRICE_EUROS,
      per: c.annual.per,
      after: promoApplied
        ? t('plansCopy.annual.promoAfter', {
            percent: formatPercent(promoApplied.percentOff, locale),
            price: formatEuros(Number(promoApplied.firstYearPrice), locale),
            annual: price(ANNUAL_PRICE_EUROS),
          })
        : c.annual.after,
    },
    mensuel: {
      name: c.monthly.name,
      desc: c.monthly.desc,
      amount: MONTHLY_PRICE_EUROS,
      per: c.monthly.per,
      after: c.monthly.after,
    },
  }
  const sel = plans[current]

  return (
    <div className={authRootClass()}>
      <header className={a.plansHeader}>
        <div className={a.plansHeaderIn}>
          <AuthLogo />
          {validated && (
            <span className={`${shop.badge} ${shop.badgeOk}`}>
              <AuthIcon name="check" small />
              {c.validated}
            </span>
          )}
        </div>
      </header>

      <main className={a.plansWrap}>
        <div className={a.plansHead}>
          <p className={a.eyebrow}>{c.eyebrow}</p>
          <h1 className={a.plansTitle}>{c.title}</h1>
          <p className={a.plansLead}>{c.lead}</p>
        </div>

        <div className={a.plansLayout}>
          <div>
            <fieldset className={a.plansList}>
              <legend className="sr-only">{c.plansLabel}</legend>
              {visiblePlans.map((id) => {
                const plan = plans[id]
                const on = id === current
                return (
                  <div key={id} className={`${a.plan} ${on ? a.planOn : ''}`}>
                    <label className={a.planPick}>
                      <input
                        type="radio"
                        name="plan"
                        value={id}
                        checked={on}
                        onChange={() => setSelected(id)}
                        disabled={isDisabled}
                      />
                      <span className={a.radio} aria-hidden="true" />
                      <span className={a.planMain}>
                        <span className={a.planName}>
                          {plan.name}
                          {id === 'early_bird' && (
                            <span className={`${shop.badge} ${a.badgeGold}`}>{t('plansCopy.launch.places', { count: offer.placesLeft })}</span>
                          )}
                        </span>
                        <span className={a.planDesc}>{plan.desc}</span>
                      </span>
                      <span className={a.planPrice}>
                        <span className={a.planAmount}>{euros(plan.amount, locale)}</span>
                        <span className={a.planPer}>{plan.per}</span>
                      </span>
                    </label>

                    {id === 'annuel' && (
                      // Code promo (formule annuelle uniquement) : s'en servir choisit l'annuel.
                      <div className={a.promo} onFocusCapture={() => setSelected('annuel')}>
                        {promoApplied ? (
                          <div className={a.promoApplied}>
                            <p className={a.hint}>
                              {t('plansCopy.promo.applied', {
                                percent: formatPercent(promoApplied.percentOff, locale),
                                price: formatEuros(Number(promoApplied.firstYearPrice), locale),
                                annual: price(ANNUAL_PRICE_EUROS),
                              })}
                            </p>
                            <button type="button" onClick={handleRemovePromo} disabled={isDisabled} className={a.textBtn}>
                              {c.promo.remove}
                            </button>
                          </div>
                        ) : !promoOpen ? (
                          <button type="button" onClick={() => setPromoOpen(true)} className={a.textBtn}>
                            {c.promo.open}
                          </button>
                        ) : (
                          <>
                            <div className={a.promoRow}>
                              <input
                                type="text"
                                value={promoInput}
                                onChange={(e) => {
                                  setPromoInput(normalizePromoCode(e.target.value))
                                  setPromoError(null)
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleApplyPromo()
                                  }
                                }}
                                placeholder={c.promo.placeholder}
                                aria-label={c.promo.label}
                                aria-invalid={promoError ? true : undefined}
                                aria-describedby={promoError ? 'promo-error' : undefined}
                                autoComplete="off"
                                className={`${shop.input} ${a.promoInput}`}
                              />
                              <button
                                type="button"
                                onClick={handleApplyPromo}
                                disabled={promoLoading || isDisabled || !promoInput}
                                className={`${shop.btn} ${shop.btnLine} ${a.promoBtn}`}
                              >
                                {promoLoading ? <AuthIcon name="loader" small className={a.spin} /> : c.promo.apply}
                              </button>
                            </div>
                            {promoError && (
                              <p id="promo-error" className={a.fieldError} role="alert">
                                {checkoutErrorText(promoError)}
                              </p>
                            )}
                          </>
                        )}
                        <p className={a.hint}>{c.promo.notCombinable}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </fieldset>

            <div className={`${shop.panel} ${a.included}`}>
              <span className={a.label}>{c.includedTitle}</span>
              <ul className={a.includedList}>
                {c.included.map((item) => (
                  <li key={item}>
                    <AuthIcon name="check" small />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <aside className={`${shop.panel} ${a.summary}`} aria-label={c.summary.title}>
            <p className={a.eyebrow}>{c.summary.title}</p>
            <div className={a.sumRow}>
              <span>{sel.name}</span>
              <b>{euros(sel.amount, locale)}</b>
            </div>
            <div className={`${a.sumRow} ${a.hint}`}>
              <span>{c.summary.vat}</span>
              <span>{vatMention}</span>
            </div>
            <div className={`${a.sumRow} ${a.sumTotal}`}>
              <span>{c.summary.today}</span>
              <span className={a.sumAmount}>{euros(sel.amount, locale)}</span>
            </div>
            <p className={a.hint}>{sel.after}</p>

            {error && <AlertBox>{checkoutErrorText(error)}</AlertBox>}

            <button
              type="button"
              onClick={() => handleSelectPlan(current)}
              disabled={isDisabled}
              className={`${shop.btn} ${shop.btnGold} ${shop.btnLg} ${shop.btnBlock}`}
            >
              {loadingPlan ? (
                <>
                  <AuthIcon name="loader" className={a.spin} />
                  {c.summary.redirecting}
                </>
              ) : (
                <>
                  <AuthIcon name="lock" />
                  {c.summary.pay}
                </>
              )}
            </button>
            <p className={`${a.hint} ${a.center}`}>{c.summary.secure}</p>
            <Link href="/tarifs" className={`${shop.link} ${a.smallLink} ${a.center}`}>
              {c.summary.rules}
            </Link>
          </aside>
        </div>
      </main>
    </div>
  )
}

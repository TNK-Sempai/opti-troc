'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Check, Loader2, Zap, Star, Crown } from 'lucide-react'
import { formatEuros, formatPercent, normalizePromoCode } from '@/lib/pricing'

interface Plan {
  id: 'early_bird' | 'mensuel' | 'annuel'
  name: string
  price: string
  period: string
  description: string
  features: string[]
  badge?: string
  badgeColor?: string
  icon: React.ElementType
  highlight?: boolean
  earlyBirdOnly?: boolean
}

const PLANS: Plan[] = [
  {
    id: 'early_bird',
    name: 'Offre de lancement',
    // Prix affiché selon offer.feeWaived (voir le rendu).
    price: '3 euros',
    period: "aujourd'hui",
    description:
      'Renouvellement automatique, résiliable à tout moment. Une offre par numéro de TVA, places limitées.',
    features: [
      'Accès complet à la marketplace',
      'Annonces illimitées',
      'Messagerie professionnelle',
      'Support prioritaire',
    ],
    badge: 'Offre exclusive',
    badgeColor: 'bg-gold text-pine-teal',
    icon: Star,
    earlyBirdOnly: true,
  },
  {
    id: 'mensuel',
    name: 'Mensuel',
    price: '14,99 €',
    period: '/ mois',
    description: 'Flexibilité totale, sans engagement',
    features: [
      'Accès complet à la marketplace',
      'Annonces illimitées',
      'Messagerie professionnelle',
      'Support standard',
    ],
    icon: Zap,
    highlight: false,
  },
  {
    id: 'annuel',
    name: 'Annuel',
    price: '129 €',
    period: '/ an',
    description: 'Économisez 51 euros par rapport au mensuel',
    features: [
      'Accès complet à la marketplace',
      'Annonces illimitées',
      'Messagerie professionnelle',
      'Support prioritaire',
    ],
    badge: 'Meilleure valeur',
    badgeColor: 'bg-fern text-white',
    icon: Crown,
    highlight: true,
  },
]

/** Messages de repli si la réponse du checkout n'en contient pas. */
const CHECKOUT_ERROR_MESSAGES: Record<string, string> = {
  OFFER_FULL: "L'offre de lancement n'est plus disponible",
  EARLY_BIRD_ALREADY_USED: "Votre compte a déjà bénéficié de l'offre de lancement",
  VAT_ALREADY_USED: "Ce numéro de TVA a déjà bénéficié d'une offre",
  VAT_REQUIRED: "Un numéro de TVA est nécessaire pour l'offre de lancement",
  FREE_GONE: "Les 50 gratuités viennent d'être attribuées. L'offre reste à 3 euros.",
  PROMO_INVALID: 'Code invalide ou indisponible',
  PROMO_NOT_COMBINABLE: "Un code promo ne se cumule pas avec l'offre de lancement",
  PROMO_ANNUAL_ONLY: "Ce code s'applique uniquement à la formule annuelle",
}

const PROMO_INVALID_MESSAGE = 'Code invalide ou indisponible'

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
  displayName: string
}

export function PlanSelectionClient({ offer, chargeDateLabel, displayName }: PlanSelectionClientProps) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  // Code promo (formule annuelle uniquement)
  const [promoOpen, setPromoOpen] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [promoApplied, setPromoApplied] = useState<AppliedPromo | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)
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
        setPromoError(
          res.status === 429 && typeof data?.message === 'string'
            ? data.message
            : PROMO_INVALID_MESSAGE
        )
      }
    } catch {
      setPromoApplied(null)
      setPromoError(PROMO_INVALID_MESSAGE)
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
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        const code = typeof data.code === 'string' ? data.code : null
        // L'offre a changé (gratuité ou places épuisées, TVA déjà utilisée) :
        // on relit l'état côté serveur pour mettre à jour la carte.
        if (code && OFFER_REFRESH_CODES.has(code)) {
          router.refresh()
        }
        // Code refusé au moment de la réservation : on retire l'aperçu.
        if (code === 'PROMO_INVALID') {
          setPromoApplied(null)
        }
        throw new Error(
          data.error ||
            (code ? CHECKOUT_ERROR_MESSAGES[code] : undefined) ||
            'Erreur lors de la création de la session'
        )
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
      setError(err instanceof Error ? err.message : 'Une erreur est survenue')
      setLoadingPlan(null)
    }
  }

  const visiblePlans = PLANS.filter((p) => !p.earlyBirdOnly || offer.available)

  return (
    <div className="min-h-dvh bg-dust-grey py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <div className="relative w-36 h-12">
              <Image src="/opti-troc-logo.png" alt="Opti-Troc" fill className="object-contain" />
            </div>
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-pine-teal mb-3">
            Choisissez votre formule
          </h1>
          <p className="text-dark-grey text-lg">
            Bienvenue{displayName ? `, ${displayName}` : ''} ! Une dernière étape avant d&apos;accéder à la plateforme.
          </p>

          {offer.available && (
            <div className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 bg-gold/10 border border-gold/30 rounded-full">
              <Star className="w-4 h-4 text-gold fill-gold" />
              <span className="text-sm font-semibold text-gold">
                Offre de lancement : {offer.placesLeft} places restantes
              </span>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 text-center max-w-xl mx-auto">
            {error}
          </div>
        )}

        {/* Plans grid */}
        <div
          className={`grid gap-6 ${
            visiblePlans.length === 3
              ? 'md:grid-cols-3'
              : visiblePlans.length === 2
              ? 'md:grid-cols-2 max-w-2xl mx-auto'
              : 'max-w-sm mx-auto'
          }`}
        >
          {visiblePlans.map((plan) => {
            const Icon = plan.icon
            const isLoading = loadingPlan === plan.id
            const isDisabled = loadingPlan !== null
            const isLaunchOffer = plan.id === 'early_bird'
            const isFree = isLaunchOffer && offer.feeWaived
            const badge = isFree ? '3 euros offerts aux 50 premiers' : plan.badge
            const isAnnual = plan.id === 'annuel'
            const annualPromo = isAnnual ? promoApplied : null
            const price = isLaunchOffer
              ? isFree
                ? '0 euro'
                : '3 euros'
              : annualPromo
              ? `${formatEuros(Number(annualPromo.firstYearPrice))} €`
              : plan.price

            return (
              <Card
                key={plan.id}
                className={`relative overflow-hidden transition-all duration-300 flex flex-col ${
                  plan.highlight
                    ? 'border-2 border-pine-teal shadow-2xl scale-[1.02]'
                    : plan.id === 'early_bird'
                    ? 'border-2 border-gold/50 shadow-xl'
                    : 'border border-light-grey shadow-lg hover:shadow-xl'
                }`}
              >
                {badge && (
                  <div className="absolute top-0 left-0 right-0 flex justify-center">
                    <span
                      className={`${plan.badgeColor} text-xs font-bold px-4 py-1 rounded-b-lg`}
                    >
                      {badge}
                    </span>
                  </div>
                )}

                <CardContent className="p-6 flex flex-col flex-1" style={{ paddingTop: badge ? '2rem' : undefined }}>
                  {/* Plan header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        plan.id === 'early_bird'
                          ? 'bg-gold/15'
                          : plan.highlight
                          ? 'bg-pine-teal/15'
                          : 'bg-fern/10'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 ${
                          plan.id === 'early_bird'
                            ? 'text-gold'
                            : plan.highlight
                            ? 'text-pine-teal'
                            : 'text-fern'
                        }`}
                      />
                    </div>
                    <h2 className="text-lg font-bold text-charcoal">{plan.name}</h2>
                  </div>

                  {/* Price */}
                  <div className="mb-4">
                    <span
                      className={`text-4xl font-extrabold ${
                        plan.id === 'early_bird'
                          ? 'text-gold'
                          : plan.highlight
                          ? 'text-pine-teal'
                          : 'text-charcoal'
                      }`}
                    >
                      {price}
                    </span>
                    <span className="text-medium-grey text-sm ml-1">{plan.period}</span>
                    {isLaunchOffer && (
                      <p className="text-sm text-dark-grey mt-1">
                        puis 129 euros par an après 90 jours d&apos;essai
                      </p>
                    )}
                  </div>

                  <p className="text-sm text-dark-grey mb-5">{plan.description}</p>

                  {isAnnual && (
                    <div className="mb-5 text-sm">
                      {annualPromo ? (
                        <div className="p-3 bg-pine-teal/5 border border-pine-teal/20 rounded-lg">
                          <p className="text-charcoal">
                            {formatPercent(annualPromo.percentOff)} % de réduction sur la première
                            année : {formatEuros(Number(annualPromo.firstYearPrice))} euros, puis 129
                            euros par an
                          </p>
                          <button
                            type="button"
                            onClick={handleRemovePromo}
                            disabled={isDisabled}
                            className="mt-1 text-xs text-medium-grey underline hover:text-charcoal"
                          >
                            Retirer le code
                          </button>
                        </div>
                      ) : !promoOpen ? (
                        <button
                          type="button"
                          onClick={() => setPromoOpen(true)}
                          className="text-xs text-medium-grey underline hover:text-charcoal"
                        >
                          Vous avez un code promo ?
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex gap-2">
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
                              placeholder="CODE"
                              aria-label="Code promo"
                              autoComplete="off"
                              className="flex-1 min-w-0 h-9 px-3 rounded-md border border-light-grey bg-white text-sm uppercase"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={handleApplyPromo}
                              disabled={promoLoading || isDisabled || !promoInput}
                              className="h-9"
                            >
                              {promoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Appliquer'}
                            </Button>
                          </div>
                          {promoError && <p className="text-xs text-red-700">{promoError}</p>}
                        </div>
                      )}
                      <p className="mt-2 text-xs text-medium-grey">
                        Un code promo ne se cumule pas avec l&apos;offre de lancement.
                      </p>
                    </div>
                  )}

                  {isFree && (
                    <div className="mb-5 p-3 bg-gold/10 border border-gold/30 rounded-lg text-sm text-charcoal">
                      Carte bancaire obligatoire. 129 euros seront prélevés automatiquement le{' '}
                      {chargeDateLabel}, sauf résiliation avant cette date depuis votre profil.
                    </div>
                  )}

                  {/* Features */}
                  <ul className="space-y-2.5 mb-6 flex-1">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2.5 text-sm">
                        <Check
                          className={`w-4 h-4 flex-shrink-0 ${
                            plan.id === 'early_bird'
                              ? 'text-gold'
                              : plan.highlight
                              ? 'text-pine-teal'
                              : 'text-fern'
                          }`}
                        />
                        <span className="text-dark-grey">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA */}
                  <Button
                    onClick={() => handleSelectPlan(plan.id)}
                    disabled={isDisabled}
                    className={`w-full font-bold h-11 ${
                      plan.id === 'early_bird'
                        ? 'bg-gold hover:bg-gold-hover text-pine-teal border-0'
                        : plan.highlight
                        ? 'bg-pine-teal hover:bg-hunter-green text-white border-0'
                        : 'bg-fern hover:bg-hunter-green text-white border-0'
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Redirection...
                      </>
                    ) : (
                      'Choisir cette formule'
                    )}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Footer note */}
        <p className="text-center text-xs text-medium-grey mt-8">
          Paiement sécurisé par Stripe. Renouvellement automatique, résiliable à tout moment
          depuis votre profil, avec effet en fin de période. Mensuel sans engagement. TVA non
          applicable, régime de franchise.
        </p>
      </div>
    </div>
  )
}

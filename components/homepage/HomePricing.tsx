import { Link } from '@/i18n/navigation'
import { isLinkAvailable } from '@/lib/site'
import { useLocale, useTranslations } from 'next-intl'
import { useCopy } from '@/i18n/use-copy'
import { formatPrice } from '@/lib/format'
import {
  ANNUAL_PRICE_EUROS,
  ANNUAL_PRICE_PER_MONTH_EUROS,
  ANNUAL_SAVING_EUROS,
  EARLY_BIRD_FEE_EUROS,
  LAUNCH_FREE_PLACES,
  LAUNCH_TOTAL_PLACES,
  MONTHLY_PRICE_EUROS,
} from '@/lib/pricing'
import type { AppLocale } from '@/lib/i18n/locales'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'

interface HomePricingProps {
  placesLeft: number
  freeLeft: number
}

export function HomePricing({ placesLeft, freeLeft }: HomePricingProps) {
  const { homePricing } = useCopy('home')
  const { vatMention } = useCopy('common')
  const { launch, annual, monthly } = homePricing
  const t = useTranslations('home.homePricing')
  const locale = useLocale() as AppLocale
  const price = (amount: number) => formatPrice(amount, locale)

  return (
    <section className={`${s.bgW} ${s.sec}`}>
      <div className={`${s.w} ${s.c}`}>
        <h2 className={`${s.disp} ${s.dM} ${s.rv}`}>{homePricing.title}</h2>
        <p className={`${s.lead} ${s.pricingLead} ${s.rv}`}>{homePricing.lead}</p>
      </div>
      <div className={`${s.wl} ${s.g3} ${s.pricingGrid}`}>
        <div className={`${s.card} ${s.cardDark} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickGold}`}>{t('launch.kicker', { total: LAUNCH_TOTAL_PLACES })}</p>
          <span className={`${s.disp} ${s.price}`}>{t('launch.price', { price: price(EARLY_BIRD_FEE_EUROS) })}</span>
          <span className={s.cardDarkText}>{t('launch.text', { annual: price(ANNUAL_PRICE_EUROS) })}</span>
          {placesLeft > 0 && <span className={`${s.mono} ${s.cardPlaces}`}>{t('launch.places', { count: placesLeft, total: LAUNCH_TOTAL_PLACES })}</span>}
          {freeLeft > 0 && <span className={s.freeBadge}>{t('launch.free', { fee: price(EARLY_BIRD_FEE_EUROS), free: LAUNCH_FREE_PLACES })}</span>}
          <Link href={launch.cta.href} className={`${s.pill} ${s.pillGold} ${s.cardCta}`}>
            {launch.cta.label}
          </Link>
        </div>

        <div className={`${s.card} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickInk}`}>{annual.kicker}</p>
          <span className={`${s.disp} ${s.price}`}>{t('annual.price', { price: price(ANNUAL_PRICE_EUROS) })}</span>
          <span className={s.muted}>{t('annual.text', { perMonth: price(ANNUAL_PRICE_PER_MONTH_EUROS) })}</span>
          <span className={s.saving}>{t('annual.saving', { saving: price(ANNUAL_SAVING_EUROS) })}</span>
          <Link href={annual.cta.href} className={`${s.pill} ${s.pillGhost} ${s.cardCta}`}>
            {annual.cta.label}
          </Link>
        </div>

        <div className={`${s.card} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickInk}`}>{monthly.kicker}</p>
          <span className={`${s.disp} ${s.price}`}>{t('monthly.price', { price: price(MONTHLY_PRICE_EUROS) })}</span>
          <span className={s.muted}>{monthly.text}</span>
          <Link href={monthly.cta.href} className={`${s.pill} ${s.pillGhost} ${s.cardCta}`}>
            {monthly.cta.label}
          </Link>
        </div>
      </div>
      <div className={`${s.w} ${s.c} ${s.pricingFoot}`}>
        {/* Lien masqué tant que la page Tarifs n'existe pas (PENDING_ROUTES). */}
        {isLinkAvailable(homePricing.details) && (
          <Link href={homePricing.details.href} className={s.tl}>
            {homePricing.details.label}
            <ChevronIcon />
          </Link>
        )}
        <p className={`${s.hint} ${s.pricingNotes}`}>{t('notes', { vat: vatMention })}</p>
      </div>
    </section>
  )
}

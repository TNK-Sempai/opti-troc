import { Link } from '@/i18n/navigation'
import { isLinkAvailable } from '@/lib/copy/common'
import { homePricing } from '@/lib/copy/home'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'

interface HomePricingProps {
  placesLeft: number
  freeLeft: number
}

export function HomePricing({ placesLeft, freeLeft }: HomePricingProps) {
  const { launch, annual, monthly } = homePricing

  return (
    <section className={`${s.bgW} ${s.sec}`}>
      <div className={`${s.w} ${s.c}`}>
        <h2 className={`${s.disp} ${s.dM} ${s.rv}`}>{homePricing.title}</h2>
        <p className={`${s.lead} ${s.pricingLead} ${s.rv}`}>{homePricing.lead}</p>
      </div>
      <div className={`${s.wl} ${s.g3} ${s.pricingGrid}`}>
        <div className={`${s.card} ${s.cardDark} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickGold}`}>{launch.kicker}</p>
          <span className={`${s.disp} ${s.price}`}>{launch.price}</span>
          <span className={s.cardDarkText}>{launch.text}</span>
          {placesLeft > 0 && <span className={`${s.mono} ${s.cardPlaces}`}>{launch.places(placesLeft)}</span>}
          {freeLeft > 0 && <span className={s.freeBadge}>{launch.free}</span>}
          <Link href={launch.cta.href} className={`${s.pill} ${s.pillGold} ${s.cardCta}`}>
            {launch.cta.label}
          </Link>
        </div>

        <div className={`${s.card} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickInk}`}>{annual.kicker}</p>
          <span className={`${s.disp} ${s.price}`}>{annual.price}</span>
          <span className={s.muted}>{annual.text}</span>
          <span className={s.saving}>{annual.saving}</span>
          <Link href={annual.cta.href} className={`${s.pill} ${s.pillGhost} ${s.cardCta}`}>
            {annual.cta.label}
          </Link>
        </div>

        <div className={`${s.card} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickInk}`}>{monthly.kicker}</p>
          <span className={`${s.disp} ${s.price}`}>{monthly.price}</span>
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
        <p className={`${s.hint} ${s.pricingNotes}`}>{homePricing.notes}</p>
      </div>
    </section>
  )
}

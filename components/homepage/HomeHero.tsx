import { Link } from '@/i18n/navigation'
import { FrameDrawing, FRAME_COLORS } from '@/components/brand/FrameDrawing'
import { useCopy } from '@/i18n/use-copy'
import { useTranslations } from 'next-intl'
import { LAUNCH_TOTAL_PLACES } from '@/lib/pricing'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'

interface HomeHeroProps {
  launch: boolean
  placesLeft: number
  /** Visiteur connecté : le bouton principal mène à son espace. */
  signedIn: boolean
}

export function HomeHero({ launch, placesLeft, signedIn }: HomeHeroProps) {
  const { homeHero } = useCopy('home')
  const t = useTranslations('home')
  const cta = signedIn ? homeHero.ctaMember : launch ? homeHero.ctaLaunch : homeHero.ctaActive

  return (
    <section className={`${s.bgB} ${s.c} ${s.hero}`}>
      <div className={s.w}>
        <h1 className={s.kick}>{homeHero.kicker}</h1>
        <p className={`${s.disp} ${s.dXl} ${s.heroTitle}`}>
          {homeHero.titleLine1}
          <br />
          <span className={s.accent}>{homeHero.titleLine2}</span>
        </p>
        <p className={`${s.lead} ${s.heroLead}`}>{homeHero.lead}</p>
        <div className={s.actions}>
          <Link href={cta.href} className={`${s.pill} ${s.pillGold}`}>
            {cta.label}
          </Link>
          <a href={homeHero.how.href} className={s.tl}>
            {homeHero.how.label}
            <ChevronIcon />
          </a>
        </div>
        {/* Ligne masquée si le décompte est indisponible ou l'offre complète. */}
        {launch && placesLeft > 0 && (
          <p className={s.places}>
            <span className={s.placesDot} aria-hidden="true" />
            <span>
              {homeHero.placesBefore}
              <b className={s.mono}>{placesLeft}</b>
              {t('homeHero.placesAfter', { count: placesLeft, total: LAUNCH_TOTAL_PLACES })}
            </span>
          </p>
        )}
      </div>
      <div className={s.heroFrame}>
        <FrameDrawing shape="pantos" color={FRAME_COLORS.gold} label={homeHero.frameLabel} />
      </div>
      <p className={`${s.mono} ${s.heroCalibre}`}>{homeHero.calibre}</p>
    </section>
  )
}

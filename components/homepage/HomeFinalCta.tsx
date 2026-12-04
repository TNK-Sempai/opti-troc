import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { homeFinal } from '@/lib/copy/home'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'

export function HomeFinalCta() {
  return (
    <section className={`${s.bgB} ${s.sec} ${s.c}`}>
      <div className={s.w}>
        <span className={`${s.finalLogo} ${s.rv}`}>
          <Image src="/opti-troc-logo-rond.png" alt={homeFinal.logoAlt} fill sizes="88px" />
        </span>
        <h2 className={`${s.disp} ${s.dL} ${s.finalTitle} ${s.rv}`}>
          {homeFinal.title1}
          <br />
          <span className={s.accent}>{homeFinal.title2}</span>
        </h2>
        <div className={`${s.actions} ${s.rv}`}>
          <Link href={homeFinal.cta.href} className={`${s.pill} ${s.pillGold}`}>
            {homeFinal.cta.label}
          </Link>
          <Link href={homeFinal.question.href} className={s.tl}>
            {homeFinal.question.label}
            <ChevronIcon />
          </Link>
        </div>
      </div>
    </section>
  )
}

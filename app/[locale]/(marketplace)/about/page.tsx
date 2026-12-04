import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { Link } from '@/i18n/navigation'
import { aboutCopy, aboutMeta } from '@/lib/copy/about'
import { PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: aboutMeta.title,
  description: aboutMeta.description,
  path: '/about',
  image: 'aPropos',
})

/** Page À propos : aucun compteur de la plateforme, aucune note de satisfaction. */
export default function AboutPage() {
  const { team, final } = aboutCopy

  return (
    <div className={s.page}>
      <section className={`${p.wrap} ${p.aboutHero}`}>
        <p className={p.eyebrow}>{aboutCopy.eyebrow}</p>
        <h1 className={`${p.h1} ${p.h1Wide}`}>{aboutCopy.title}</h1>
        <p className={p.leadLeft}>{aboutCopy.lead}</p>
      </section>

      <ul className={`${p.wrap} ${p.pillars}`}>
        {aboutCopy.pillars.map((pillar) => (
          <li key={pillar.title} className={`${s.panel} ${p.pillar}`}>
            <span className={p.iconTile}>
              <PathIcon d={pillar.icon} />
            </span>
            <h2 className={p.h3}>{pillar.title}</h2>
            <p>{pillar.text}</p>
          </li>
        ))}
      </ul>

      <section className={p.team} aria-labelledby="equipe-titre">
        <div className={`${p.wrap} ${p.teamInner}`}>
          <div>
            <h2 id="equipe-titre" className={p.h2}>
              {team.title}
            </h2>
            <p className={p.teamText}>{team.text}</p>
          </div>
          <dl className={p.facts}>
            {team.facts.map((fact) => (
              <div key={fact.label} className={p.fact}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={`${p.wrap} ${p.final} ${p.aboutFinal}`}>
        <h2 className={`${p.h2} ${p.finalTitle}`}>{final.title}</h2>
        <div className={p.finalActions}>
          <Link href={final.register.href} className={`${s.btn} ${s.btnGold} ${s.btnLg}`}>
            {final.register.label}
          </Link>
          <Link href={final.contact.href} className={`${s.btn} ${s.btnLine} ${s.btnLg}`}>
            {final.contact.label}
          </Link>
        </div>
      </section>
    </div>
  )
}

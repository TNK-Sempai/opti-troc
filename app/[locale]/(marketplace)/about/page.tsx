import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { Link } from '@/i18n/navigation'
import { getCopy } from '@/i18n/server'
import { PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export async function generateMetadata(): Promise<Metadata> {
  const { aboutMeta } = await getCopy('about')
  return pageMetadataForRequest({
    title: aboutMeta.title,
    description: aboutMeta.description,
    path: '/about',
    image: 'aPropos',
  })
}

/** Icônes des trois piliers (chemins SVG 24 x 24), par nom. */
const ICON: Record<string, string> = {
  shieldCheck: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
  swap: 'M7 7h11l-3-3M17 17H6l3 3',
  calibre: 'M3 12h18M3 8v8M21 8v8',
}

/** Page À propos : aucun compteur de la plateforme, aucune note de satisfaction. */
export default async function AboutPage() {
  const { aboutCopy } = await getCopy('about')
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
              <PathIcon d={ICON[pillar.icon] ?? ''} />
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

import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { getLaunchOfferCounts } from '@/lib/launch-offer'
import { tarifsCopy, tarifsMeta } from '@/lib/copy/tarifs'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export const dynamic = 'force-dynamic'

export const generateMetadata = (): Promise<Metadata> => pageMetadataForRequest({
  title: tarifsMeta.title,
  description: tarifsMeta.description,
  path: '/tarifs',
  image: 'tarifs',
})

function CheckList({ items, children }: { items: readonly string[]; children?: ReactNode }) {
  return (
    <ul className={p.planList}>
      {children}
      {items.map((item) => (
        <li key={item}>
          <PathIcon d={ICONS.check} small />
          {item}
        </li>
      ))}
    </ul>
  )
}

export default async function TarifsPage() {
  // Places réelles, jamais écrites en dur. 0 = complet ou lecture impossible : ligne masquée.
  const { placesLeft, freeLeft } = await getLaunchOfferCounts()
  const { hero, plans, matrix, conditions, rules, final } = tarifsCopy

  return (
    <div className={s.page}>
      <section className={`${p.wrap} ${p.center} ${p.heroTop}`}>
        <p className={p.eyebrow}>{hero.eyebrow}</p>
        <h1 className={`${p.h1} ${p.h1Narrow}`}>{hero.title}</h1>
        <p className={p.lead}>{hero.lead}</p>
        <nav aria-label={hero.navLabel} className={p.pageNav}>
          {hero.nav.map((item) => (
            <a key={item.href} href={item.href} className={s.chip}>
              {item.label}
            </a>
          ))}
        </nav>
      </section>

      <section id="formules" className={`${p.wrap} ${p.plansSec}`} aria-label={hero.nav[0].label}>
        <ul className={p.plans}>
          <li className={`${p.plan} ${p.planDark} ${p.rise}`}>
            <span className={p.planHead}>
              <span>{plans.launch.name}</span>
              <span className={p.planBadge}>{plans.launch.badge}</span>
            </span>
            <span>
              <span className={p.planPrice}>{plans.launch.price}</span>
              <span className={p.planUnit}>{plans.launch.unit}</span>
            </span>
            <CheckList items={plans.launch.items}>
              {freeLeft > 0 && (
                <li>
                  <PathIcon d={ICONS.check} small />
                  <b>{plans.launch.free}</b>
                </li>
              )}
            </CheckList>
            {placesLeft > 0 && <span className={p.planPlaces}>{plans.launch.places(placesLeft)}</span>}
            <Link href={plans.launch.cta.href} className={`${s.btn} ${s.btnGold} ${s.btnBlock} ${p.planCta}`}>
              {plans.launch.cta.label}
            </Link>
          </li>

          {[plans.annual, plans.monthly].map((plan) => (
            <li key={plan.name} className={`${p.plan} ${p.rise}`}>
              <span className={p.planHead}>{plan.name}</span>
              <span>
                <span className={p.planPrice}>{plan.price}</span>
                <span className={p.planUnit}>{plan.unit}</span>
              </span>
              <CheckList items={plan.items} />
              <Link href={plan.cta.href} className={`${s.btn} ${s.btnLine} ${s.btnBlock} ${p.planCta}`}>
                {plan.cta.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className={`${s.hint} ${p.notes}`}>{plans.notes}</p>
      </section>

      <section id="inclus" className={`${p.wrap} ${p.section}`} aria-labelledby="inclus-titre">
        <div className={p.introNarrow}>
          <p className={p.eyebrow}>{matrix.eyebrow}</p>
          <h2 id="inclus-titre" className={p.h2}>
            {matrix.title}
          </h2>
        </div>
        <div className={`${s.panel} ${p.matrix}`} role="table" aria-label={matrix.title}>
          <div className={`${p.mxRow} ${p.mxHead}`} role="row">
            <span role="columnheader">{matrix.head.feature}</span>
            <span role="columnheader">{matrix.head.visitor}</span>
            <span role="columnheader" className={p.mxMember}>
              {matrix.head.member}
            </span>
          </div>
          {matrix.rows.map((row) => (
            <div key={row.t} className={p.mxRow} role="row">
              <span role="cell">
                <span className={p.mxT}>{row.t}</span>
                <span className={s.hint}>{row.d}</span>
              </span>
              <span role="cell" className={p.mxCell}>
                {row.visitor ? (
                  <span className={`${p.dot} ${p.dotYes}`}>
                    <PathIcon d={ICONS.check} small label={matrix.included} />
                  </span>
                ) : (
                  <span className={`${p.dot} ${p.dotNo}`}>
                    <PathIcon d={ICONS.minus} small label={matrix.notIncluded} />
                  </span>
                )}
              </span>
              <span role="cell" className={p.mxCell}>
                <span className={`${p.dot} ${p.dotMember}`}>
                  <PathIcon d={ICONS.check} small label={matrix.included} />
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section id="conditions" className={`${p.wrap} ${p.section}`} aria-labelledby="conditions-titre">
        <div className={p.half}>
          <div>
            <p className={p.eyebrow}>{conditions.eyebrow}</p>
            <h2 id="conditions-titre" className={p.h2}>
              {conditions.title}
            </h2>
            <p className={p.halfLead}>{conditions.lead}</p>
            <Link href={conditions.cta.href} className={`${s.btn} ${s.btnLine}`}>
              {conditions.cta.label}
            </Link>
          </div>
          <ul className={p.c2}>
            {conditions.items.map((item) => (
              <li key={item.t} className={`${s.panel} ${p.term}`}>
                <span className={p.termT}>
                  <PathIcon d={item.icon} small />
                  {item.t}
                </span>
                <p className={p.termD}>{item.d}</p>
                {'link' in item && item.link && (
                  <Link href={item.link.href} className={`${s.link} ${p.termLink}`}>
                    {item.link.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="reglement" className={p.rulesBand} aria-labelledby="reglement-titre">
        <div className={`${p.wrap} ${p.rulesInner}`}>
          <div className={p.mainAside}>
            <div>
              <p className={p.eyebrow}>{rules.eyebrow}</p>
              <h2 id="reglement-titre" className={`${p.h2} ${p.rulesTitle}`}>
                {rules.title}
              </h2>
              <ol className={p.rules}>
                {rules.items.map((rule, index) => (
                  <li key={rule.t} className={p.rule}>
                    <span className={p.ruleN} aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <span className={p.ruleT}>{rule.t}</span>
                      <span className={p.ruleD}>{rule.d}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <aside className={p.sanctions} aria-labelledby="sanctions-titre">
              <p id="sanctions-titre" className={`${p.eyebrow} ${p.sanctionsTitle}`}>
                {rules.sanctionsTitle}
              </p>
              <ol className={p.sanctionList}>
                {rules.sanctions.map((item, index) => (
                  <li key={item.t} className={p.sanction}>
                    <span className={p.sanctionN} aria-hidden="true">
                      {index + 1}
                    </span>
                    <span>
                      <b>{item.t}</b>
                      <span className={p.sanctionD}>{item.d}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className={p.fraud}>{rules.fraud}</p>
              <Link href={rules.report.href} className={`${s.btn} ${s.btnGold} ${s.btnBlock}`}>
                {rules.report.label}
              </Link>
            </aside>
          </div>
        </div>
      </section>

      <section className={`${p.wrap} ${p.final}`} aria-labelledby="question-titre">
        <div>
          <h2 id="question-titre" className={`${p.h2} ${p.finalTitle}`}>
            {final.title}
          </h2>
          <p className={p.finalText}>
            {final.textBefore}
            <a href={`mailto:${final.email}`} className={s.link}>
              {final.email}
            </a>
          </p>
        </div>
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

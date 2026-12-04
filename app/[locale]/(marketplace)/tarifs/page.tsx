import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { getLaunchOfferCounts } from '@/lib/launch-offer'
import { getTranslations } from 'next-intl/server'
import { currentLocale, getCopy } from '@/i18n/server'
import { formatPrice } from '@/lib/format'
import { CONTACT_EMAIL } from '@/lib/site'
import { EARLY_BIRD_TRIAL_DAYS } from '@/lib/launch-offer'
import {
  ANNUAL_PRICE_EUROS,
  ANNUAL_PRICE_PER_MONTH_EUROS,
  ANNUAL_SAVING_EUROS,
  EARLY_BIRD_FEE_EUROS,
  LAUNCH_FREE_PLACES,
  LAUNCH_TOTAL_PLACES,
  MONTHLY_PRICE_EUROS,
} from '@/lib/pricing'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { tarifsMeta } = await getCopy('tarifs')
  return pageMetadataForRequest({
    title: tarifsMeta.title,
    description: tarifsMeta.description,
    path: '/tarifs',
    image: 'tarifs',
  })
}

/** Icônes à trait fin des conditions (chemins SVG 24 x 24), par nom. */
const ICON: Record<string, string> = {
  building: 'M4 21V5h10v16M14 9h6v12',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  card: 'M3 6h18v13H3zM3 10h18',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  cross: 'M6 6l12 12M18 6 6 18',
  swap: 'M7 7h11l-3-3M17 17H6l3 3',
  message: 'M4 5h16v11H9l-5 4z',
  alert: 'M12 8v5M12 16h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
}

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
  const [locale, { tarifsCopy }, { vatMention }, tAll] = await Promise.all([
    currentLocale(),
    getCopy('tarifs'),
    getCopy('common'),
    getTranslations('tarifs'),
  ])
  const t = (key: string, values?: Record<string, string | number>) =>
    (tAll as unknown as (k: string, v?: Record<string, string | number>) => string)(`tarifsCopy.${key}`, values)
  const price = (amount: number) => formatPrice(amount, locale)
  const { hero, matrix, rules, final } = tarifsCopy
  const plans = {
    launch: {
      ...tarifsCopy.plans.launch,
      badge: t('plans.launch.badge', { total: LAUNCH_TOTAL_PLACES }),
      price: t('plans.launch.price', { price: price(EARLY_BIRD_FEE_EUROS) }),
      unit: t('plans.launch.unit', { days: EARLY_BIRD_TRIAL_DAYS }),
      free: t('plans.launch.free', { fee: price(EARLY_BIRD_FEE_EUROS), free: LAUNCH_FREE_PLACES }),
      items: [t('plans.launch.annualLine', { annual: price(ANNUAL_PRICE_EUROS) }), ...tarifsCopy.plans.launch.items],
      places: (count: number) => t('plans.launch.places', { count, total: LAUNCH_TOTAL_PLACES }),
    },
    annual: {
      ...tarifsCopy.plans.annual,
      price: t('plans.annual.price', { price: price(ANNUAL_PRICE_EUROS) }),
      items: [
        t('plans.annual.perMonth', { perMonth: price(ANNUAL_PRICE_PER_MONTH_EUROS) }),
        t('plans.annual.saving', { saving: price(ANNUAL_SAVING_EUROS) }),
        ...tarifsCopy.plans.annual.items,
      ],
    },
    monthly: { ...tarifsCopy.plans.monthly, price: t('plans.monthly.price', { price: price(MONTHLY_PRICE_EUROS) }) },
    notes: t('plans.notes', { vat: vatMention }),
  }
  const conditions = {
    ...tarifsCopy.conditions,
    items: tarifsCopy.conditions.items.map((item, index) => ({
      ...item,
      icon: ICON[item.icon] ?? '',
      // Seule la condition « Offre de lancement » porte des chiffres.
      d: item.d.includes('{')
        ? t(`conditions.items.${index}.d`, {
            total: LAUNCH_TOTAL_PLACES,
            free: LAUNCH_FREE_PLACES,
            fee: price(EARLY_BIRD_FEE_EUROS),
            days: EARLY_BIRD_TRIAL_DAYS,
          })
        : item.d,
    })),
  }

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
            <a href={`mailto:${CONTACT_EMAIL}`} className={s.link}>
              {CONTACT_EMAIL}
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

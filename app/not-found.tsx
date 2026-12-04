import type { Metadata } from 'next'
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { getValidatedUser } from '@/lib/auth-helpers'
import { getCopy } from '@/i18n/server'
import {
  countActiveListings,
  loadLaunchListings,
  SHOP_LISTINGS_THRESHOLD,
} from '@/components/shop/shop-data'
import { ShopCard } from '@/components/shop/ShopCard'
import { Icon } from '@/components/shop/ShopIcons'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'

export async function generateMetadata(): Promise<Metadata> {
  const { notFoundMeta } = await getCopy('notfound')
  return { title: notFoundMeta.title }
}

const LINE_SIZE = [p.l1, p.l2, p.l3, p.l4, p.l5, p.l6, p.l7]
const TONE: Record<string, string> = { pine: p.tonePine, ink: p.toneInk, ink2: p.toneInk2, ink3: p.toneInk3 }
const LATEST_COUNT = 4

/**
 * Page 404 globale (routes inconnues et annonces introuvables).
 * notFound() l'affiche dans le layout de la page appelante (marketplace,
 * espace membre, admin), qui apporte déjà son en-tête et son pied de page :
 * elle n'en ajoute donc pas, pour ne jamais les doubler.
 */
export default async function NotFound() {
  const [validatedUser, activeCount] = await Promise.all([getValidatedUser(), countActiveListings()])
  // Même seuil que l'accueil : pas de rangée d'annonces en état de lancement.
  const latest = activeCount >= SHOP_LISTINGS_THRESHOLD ? (await loadLaunchListings()).slice(0, LATEST_COUNT) : []
  const { notFoundCopy: c } = await getCopy('notfound')

  return (
    <div className={s.page}>
        <section className={`${p.wrap} ${p.nfWrap}`}>
          <div className={`${p.half} ${p.nfGrid}`}>
            <figure className={`${p.chart} ${p.rise}`} aria-label={c.chartLabel}>
              <span className={p.chartCaption} aria-hidden="true">
                {c.chartCaption}
              </span>
              <ol className={p.chartLines} aria-hidden="true">
                {c.lines.map((line, index) => (
                  <li key={line.text} className={p.chartLine}>
                    <span className={`${p.chartText} ${LINE_SIZE[index]} ${TONE[line.tone]}`}>{line.text}</span>
                    <span className={p.chartAcuity}>{line.acuity}</span>
                  </li>
                ))}
              </ol>
            </figure>

            <div className={p.nfText}>
              <div className={`${p.nfBrand} ${p.rise}`}>
                <span className={p.nfLogo}>
                  <Image src="/opti-troc-symbole-rond.png" alt={c.logoAlt} fill sizes="84px" />
                </span>
                <span className={p.eyebrow}>{c.eyebrow}</span>
              </div>
              <h1 className={`${p.h1} ${p.nfTitle} ${p.rise}`}>{c.title}</h1>
              <p className={`${p.nfLead} ${p.rise}`}>{c.text}</p>
              <div className={`${p.finalActions} ${p.rise}`}>
                <Link href={c.shop.href} className={`${s.btn} ${s.btnGold} ${s.btnLg}`}>
                  {c.shop.label}
                  <PathIcon d={ICONS.arrowRight} />
                </Link>
                <Link href={c.home.href} className={`${s.btn} ${s.btnLine} ${s.btnLg}`}>
                  {c.home.label}
                </Link>
              </div>
              <form role="search" action="/shop" method="get" className={`${s.search} ${p.nfSearch} ${p.rise}`}>
                <Icon name="search" />
                <input type="search" name="search" aria-label={c.search.label} placeholder={c.search.placeholder} />
              </form>
            </div>
          </div>
        </section>

        {latest.length > 0 && (
          <section className={`${p.wrap} ${p.nfLatest}`} aria-labelledby="derniers-arrivages">
            <div className={s.sectionHead}>
              <h2 id="derniers-arrivages" className={s.h2}>
                {c.latestTitle}
              </h2>
              <Link href={c.latestAll.href} className={`${s.link} ${s.mHide}`}>
                {c.latestAll.label}
                <PathIcon d={ICONS.arrowRight} small />
              </Link>
            </div>
            <ul className={`${s.g4} ${s.hscroll}`}>
              {latest.map((card) => (
                <li key={card.id}>
                  <ShopCard card={card} showPrices={validatedUser?.isValidated ?? false} />
                </li>
              ))}
            </ul>
          </section>
        )}
    </div>
  )
}

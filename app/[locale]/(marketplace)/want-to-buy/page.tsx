import type { Metadata } from 'next'
import { pageMetadataForRequest } from '@/lib/seo-request'
import { Link } from '@/i18n/navigation'
import { getValidatedUser } from '@/lib/auth-helpers'
import { getCopy } from '@/i18n/server'
import { HOME_WANTED_THRESHOLD } from '@/components/homepage/home-data'
import {
  countActiveWanted,
  loadPublicWanted,
  parseWantedPage,
} from '@/components/wanted-items/wanted-data'
import { WantedCard } from '@/components/wanted-items/WantedCard'
import { ICONS, PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'
import w from '@/components/wanted-items/wanted.module.css'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const { wantedMeta } = await getCopy('wanted')
  return pageMetadataForRequest({
    title: wantedMeta.title,
    description: wantedMeta.description,
    path: '/want-to-buy',
    image: 'recherches',
  })
}

const PLUS = 'M12 5v14M5 12h14'

export default async function WantToBuyPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams
  const page = parseWantedPage(params.page)
  const [viewer, activeCount] = await Promise.all([getValidatedUser(), countActiveWanted()])
  const { items, hasMore } = await loadPublicWanted(page, viewer?.userId ?? null)
  // Même seuil que l'accueil : sous 3 recherches actives, état de lancement.
  const launch = activeCount < HOME_WANTED_THRESHOLD
  const { wantedPublicCopy: c } = await getCopy('wanted')

  return (
    <div className={s.page}>
      <section className={w.band}>
        <div className={`${p.wrap} ${w.bandInner}`}>
          <div>
            <p className={p.eyebrow}>{c.eyebrow}</p>
            <h1 className={`${p.h1} ${w.bandTitle}`}>{c.title}</h1>
            <p className={w.bandLead}>{c.lead}</p>
          </div>
          <div className={`${s.panel} ${w.publishCard}`}>
            <span className={w.publishText}>
              <b>{c.publishTitle}</b>
              <span className={s.hint}>{c.publishText}</span>
            </span>
            <Link href={c.publish.href} className={`${s.btn} ${s.btnGold}`}>
              <PathIcon d={PLUS} />
              {c.publish.label}
            </Link>
          </div>
        </div>
      </section>

      <div className={`${p.wrap} ${w.listWrap}`}>
        {items.length > 0 && (
          <ul className={`${w.grid} ${s.stagger}`}>
            {items.map((item) => (
              <li key={item.id}>
                <WantedCard item={item} isValidated={viewer?.isValidated ?? false} isLoggedIn={Boolean(viewer)} />
              </li>
            ))}
          </ul>
        )}

        {launch ? (
          <div className={s.empty}>
            <h2 className={`${s.h2} ${s.emptyTitle}`}>{c.launch.title}</h2>
            <p className={`${s.muted} ${s.emptyText}`}>{c.launch.text}</p>
            <div className={s.emptyActions}>
              <Link href={c.launch.publish.href} className={`${s.btn} ${s.btnGold}`}>
                {c.launch.publish.label}
              </Link>
              <Link href={c.launch.shop.href} className={`${s.btn} ${s.btnLine}`}>
                {c.launch.shop.label}
              </Link>
            </div>
          </div>
        ) : (
          hasMore && (
            <div className={s.more}>
              <Link href={`/want-to-buy?page=${page + 1}`} className={`${s.btn} ${s.btnLine}`} scroll={false}>
                {c.more}
                <PathIcon d={ICONS.chevronDown} small />
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  )
}

import type { Metadata } from 'next'
import { localeRedirect } from '@/i18n/server'
import { after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { logError } from '@/lib/logger'
import { euros } from '@/lib/copy/home'
import { wantedCalibre, wantedDashboardCopy as c } from '@/lib/copy/wanted'
import { loadMyWanted } from '@/components/wanted-items/wanted-data'
import { WantedCreateForm } from '@/components/wanted-items/WantedCreateForm'
import { MyWantedItem } from '@/components/wanted-items/MyWantedItem'
import { parseWantedPrefill } from '@/lib/wanted-prefill'
import { loginHref } from '@/lib/safe-redirect'
import { wantedProductLine, wantedTitle } from '@/lib/copy/produits'
import { ShopCard } from '@/components/shop/ShopCard'
import { PathIcon } from '@/components/pages/PathIcon'
import s from '@/components/shop/shop.module.css'
import p from '@/components/pages/pages.module.css'
import w from '@/components/wanted-items/wanted.module.css'
import { currentLocale } from '@/i18n/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Mes recherches',
}

const PLUS = 'M12 5v14M5 12h14'

export default async function DashboardWantedItemsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const locale = await currentLocale()
  // Formulaire prérempli depuis une fiche vendue (bloc 13) : rien n'est
  // enregistré sans clic sur Publier.
  const prefill = parseWantedPrefill(await searchParams)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return localeRedirect(loginHref('/dashboard/wanted-items'))
  }

  // L'état lu / non lu est lu d'abord : la marque Nouveau reste visible sur
  // cette page, même si les notifications sont marquées lues juste après.
  const items = await loadMyWanted(user.id)

  // Toutes les notifications du membre passent à lues, avec le client de
  // session (règle RLS « Users can update their own notifications »).
  // Lancé maintenant, attendu par after() : la page n'attend pas.
  if (items.some((item) => item.newListingIds.length > 0)) {
    const markRead = Promise.resolve(
      supabase
        .from('wanted_item_notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
    ).then(({ error }) => {
      if (error) logError('wanted.notifications.read', error)
    })
    after(markRead)
  }
  // Le layout du tableau de bord n'admet que les membres en règle : prix visibles.
  const showPrices = true

  return (
    <div className={s.page}>
      <div className={`${p.wrap} ${w.mineWrap}`}>
        <div className={w.mineGrid}>
          <section className={w.mineMain}>
            <h1 className={`${p.h2} ${w.mineTitle}`}>{c.title}</h1>
            <p className={w.mineLead}>{c.lead}</p>
            <a href={c.newAnchor.href} className={`${s.btn} ${s.btnGold} ${w.newLink}`}>
              <PathIcon d={PLUS} />
              {c.newAnchor.label}
            </a>

            {items.length === 0 ? (
              <p className={`${s.panel} ${w.form} ${w.note}`}>{c.empty}</p>
            ) : (
              <ul className={w.mineList}>
                {items.map((item, index) => {
                  const title = wantedTitle(item)
                  const spec = [
                    wantedProductLine(item),
                    item.reference,
                    wantedCalibre(item.size_lens, item.size_bridge, item.size_temple),
                    `${c.budget} ${item.max_price != null ? euros(Number(item.max_price), locale) : c.noBudget}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <li key={item.id}>
                      <MyWantedItem
                        item={item}
                        title={title}
                        spec={spec}
                        matchCount={item.matches.length}
                        defaultOpen={index === 0}
                      >
                        <ul className={w.matches}>
                          {item.matches.map((card) => (
                            <li key={card.id} className={w.matchItem}>
                              {item.newListingIds.includes(card.id) && (
                                <span className={w.newMatch}>{c.newMatch}</span>
                              )}
                              <ShopCard card={card} showPrices={showPrices} />
                            </li>
                          ))}
                        </ul>
                      </MyWantedItem>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <WantedCreateForm defaults={prefill ?? undefined} />
        </div>
      </div>
    </div>
  )
}

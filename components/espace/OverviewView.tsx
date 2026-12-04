/**
 * Aperçu de l'espace membre (bloc 7), design-ref/espace/Espace.dc.html.
 */
import { Link } from '@/i18n/navigation'
import { euros } from '@/lib/copy/home'
import { wantedDashboardCopy } from '@/lib/copy/wanted'
import { espaceCommon, overviewCopy as c, subscriptionCopy as sc } from '@/lib/copy/espace'
import type { OverviewData } from './espace-data'
import type { SubscriptionView } from './subscription-view'
import {
  EspaceIcon,
  ListingStatusBadge,
  ListingThumb,
  initialsOf,
  listingSpec,
  type EspaceIconName,
} from './EspaceParts'
import { ListingActions } from './ListingActions'
import { BillingButton } from './BillingButton'
import { listingStatusOf } from '@/lib/copy/listing-statuses'
import shop from '@/components/shop/shop.module.css'
import e from './espace.module.css'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

const MESSAGES_HREF = '/dashboard/messages'
const WANTED_HREF = '/dashboard/wanted-items'

interface TodoItem {
  key: string
  icon: EspaceIconName
  tone: string
  title: string
  sub: string | null
  cta: string
  href: string
}

function TodoRow({ item }: { item: TodoItem }) {
  return (
    <Link href={item.href} className={e.todo}>
      <span className={`${e.todoIcon} ${item.tone}`}>
        <EspaceIcon name={item.icon} />
      </span>
      <span className={e.todoText}>
        <span className={e.todoTitle}>{item.title}</span>
        {item.sub && <span className={`${e.hint} ${e.todoSub}`}>{item.sub}</span>}
      </span>
      <span className={`${e.todoCta} ${e.mHide}`}>
        {item.cta}
        <EspaceIcon name="arrowRight" small />
      </span>
      <span className={`${e.todoChevron} ${e.mOnly}`}>
        <EspaceIcon name="chevronRight" />
      </span>
    </Link>
  )
}

export interface OverviewViewProps {
  firstName: string | null
  companyName: string | null
  isAdmin: boolean
  /** Création d'annonce permise (abonnement actif ou admin). */
  canCreate: boolean
  /** Onglet de la section Mes annonces. */
  mineTab: 'online' | 'sold'
  sub: SubscriptionView
  data: OverviewData
}

/** Aperçu de l'espace : affichage seul, les données viennent de la page. */
export function OverviewView({ firstName, companyName, isAdmin, canCreate, mineTab, sub, data }: OverviewViewProps) {
  const locale = useLocale() as AppLocale
  const mineList = mineTab === 'sold' && data.soldCount > 0 ? data.recentSold : data.recentOnline
  const todo: TodoItem[] = []
  const { messages } = data
  if (messages.unreadTotal > 0) {
    todo.push({
      key: 'messages',
      icon: 'message',
      tone: e.todoPine,
      title: c.todo.unreadTitle(messages.unreadTotal),
      sub: messages.latestUnread
        ? c.todo.unreadSub(messages.latestUnread.who, messages.latestUnread.about)
        : null,
      cta: c.todo.unreadCta,
      href: messages.latestUnread ? `${MESSAGES_HREF}?conversation=${messages.latestUnread.id}` : MESSAGES_HREF,
    })
  }
  if (data.wantedUnread) {
    todo.push({
      key: 'wanted',
      icon: 'search',
      tone: e.todoGold,
      title: c.todo.wantedTitle(data.wantedUnread.name, data.wantedUnread.count),
      sub: null,
      cta: c.todo.wantedCta,
      href: WANTED_HREF,
    })
  }
  for (const { listing, days } of data.stale) {
    todo.push({
      key: `stale-${listing.card.id}`,
      icon: 'clock',
      tone: e.todoWell,
      title: c.todo.staleTitle(listing.title, days),
      sub: c.todo.staleSub,
      cta: c.todo.staleCta,
      href: `/dashboard/listings/${listing.card.id}/edit`,
    })
  }

  const subtitle = [companyName, todo.length > 0 ? c.attention(todo.length) : null]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className={shop.page}>
      <div className={e.wrap}>
        <div className={e.head}>
          <div>
            <h1 className={e.h1}>{c.hello(firstName)}</h1>
            {subtitle && <p className={e.sub}>{subtitle}</p>}
          </div>
          {canCreate && (
            <Link href={espaceCommon.newListing.href} className={`${shop.btn} ${shop.btnGold} ${e.mHide}`}>
              <EspaceIcon name="plus" />
              {espaceCommon.newListing.label}
            </Link>
          )}
        </div>

        <div className={e.layout}>
          <div className={`${e.mainCol} ${e.rise}`}>
            {todo.length > 0 && (
              <section className={`${shop.panel} ${e.box}`} aria-labelledby="todo-title">
                <div className={e.boxHead}>
                  <h2 id="todo-title" className={e.eyebrow}>
                    {c.todo.title}
                  </h2>
                </div>
                <ul className={e.list}>
                  {todo.map((item) => (
                    <li key={item.key}>
                      <TodoRow item={item} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="mine-title">
              <div className={e.sectionHead}>
                <h2 id="mine-title" className={e.h2}>
                  {c.mine.title}
                </h2>
                {data.soldCount > 0 ? (
                  <nav className={`${shop.seg} ${e.segCompact}`} aria-label={c.mine.title}>
                    <Link href="/dashboard" scroll={false} aria-current={mineTab === 'online' ? 'true' : undefined}>
                      {c.mine.onlineTab(data.onlineCount)}
                    </Link>
                    <Link href="/dashboard?annonces=vendues" scroll={false} aria-current={mineTab === 'sold' ? 'true' : undefined}>
                      {c.mine.soldTab(data.soldCount)}
                    </Link>
                  </nav>
                ) : (
                  data.onlineCount > 0 && (
                    <div className={`${shop.seg} ${e.mHide}`}>
                      <span className={`${e.segStatic}`}>{c.mine.onlineTab(data.onlineCount)}</span>
                    </div>
                  )
                )}
              </div>
              <div className={`${shop.panel} ${e.box}`}>
                {mineList.length === 0 ? (
                  <div className={e.empty}>
                    <p className={e.emptyTitle}>{c.mine.emptyTitle}</p>
                    <p className={e.emptyText}>{c.mine.emptyText}</p>
                    {canCreate && (
                      <Link href={espaceCommon.newListing.href} className={`${shop.btn} ${shop.btnGold}`}>
                        <EspaceIcon name="plus" />
                        {c.mine.emptyCta}
                      </Link>
                    )}
                  </div>
                ) : (
                  <ul className={e.list}>
                    {mineList.map((l) => (
                      <li key={l.card.id} className={e.row}>
                        <ListingThumb photoUrl={l.card.photoUrl} dim={listingStatusOf(l.status)?.dim} category={l.card.itemCategory} alt={l.title} />
                        <span className={e.rowMain}>
                          <Link href={`/dashboard/listings/${l.card.id}`} className={e.rowTitle}>
                            {l.title}
                          </Link>
                          {listingSpec(l.card) && <span className={e.spec}>{listingSpec(l.card)}</span>}
                          <span className={e.rowMeta}>
                            <ListingStatusBadge status={l.status} />
                            {l.card.price != null && (
                              <span className={`${e.rowPriceSm} ${e.mOnly}`}>{euros(Number(l.card.price), locale)}</span>
                            )}
                          </span>
                        </span>
                        <span className={`${e.stats} ${e.mHide}`}>
                          <span className={e.stat}>
                            <EspaceIcon name="eye" small />
                            {espaceCommon.views(l.views)}
                          </span>
                          {/* Contacts masqués : listings.contacts_count n'est encore mis à
                              jour nulle part. À réafficher quand le compteur sera branché
                              (espaceCommon.contacts, icône message). */}
                        </span>
                        {l.card.price != null && (
                          <span className={`${e.rowPrice} ${e.mHide}`}>{euros(Number(l.card.price), locale)}</span>
                        )}
                        <ListingActions id={l.card.id} title={l.title} status={l.status} soldAt={l.card.soldAt} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>

          <aside className={`${e.asideCol} ${e.rise}`}>
            <section className={`${shop.panel} ${e.box}`} aria-labelledby="messages-title">
              <div className={e.boxHead}>
                <h2 id="messages-title" className={e.eyebrow}>
                  {c.messages.title}
                </h2>
                <Link href={MESSAGES_HREF} className={e.linkBtn}>
                  {c.messages.all}
                </Link>
              </div>
              {messages.recent.length === 0 ? (
                <div className={e.empty}>
                  <p className={e.emptyText}>{c.messages.empty}</p>
                </div>
              ) : (
                <ul className={e.list}>
                  {messages.recent.map((m) => {
                    const unread = m.unread > 0
                    const who = m.who ?? c.messages.unknown
                    return (
                      <li key={m.id}>
                        <Link href={`${MESSAGES_HREF}?conversation=${m.id}`} className={e.msg}>
                          <span className={`${e.avatar} ${unread ? '' : e.avatarRead}`} aria-hidden="true">
                            {initialsOf(who)}
                          </span>
                          <span className={e.msgBody}>
                            <span className={e.msgTop}>
                              <span className={`${e.msgWho} ${unread ? e.msgUnread : ''}`}>{who}</span>
                              {m.at && <span className={e.hint}>{espaceCommon.messageWhen(m.at)}</span>}
                            </span>
                            {m.text && (
                              <span className={`${e.msgText} ${unread ? e.msgTextUnread : ''}`}>{m.text}</span>
                            )}
                            {m.about && <span className={e.msgAbout}>{m.about}</span>}
                          </span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            {!isAdmin && (
              <section className={`${shop.panel} ${e.boxPad}`} aria-labelledby="sub-title">
                <div className={e.boxHeadFlat}>
                  <h2 id="sub-title" className={e.eyebrow}>
                    {c.subscription.title}
                  </h2>
                  <span
                    className={`${shop.badge} ${
                      sub.tone === 'ok' ? shop.badgeOk : sub.tone === 'gold' ? e.badgeGold : sub.tone === 'warn' ? e.badgeWarn : ''
                    }`}
                  >
                    {sub.statusLabel}
                  </span>
                </div>
                <div className={e.planName}>{sub.planLabel}</div>
                {sub.launchTrial && (
                  <>
                    <div className={e.hint}>{sc.launchNext(sub.launchTrial.end)}</div>
                    <div
                      className={e.bar}
                      role="progressbar"
                      aria-valuemin={1}
                      aria-valuemax={sub.launchTrial.total}
                      aria-valuenow={sub.launchTrial.day}
                      aria-valuetext={sc.dayOf(sub.launchTrial.day, sub.launchTrial.total)}
                    >
                      <div className={e.barFill} style={{ width: `${sub.launchTrial.percent}%` }} />
                    </div>
                    <div className={`${e.hint} ${e.barLegend}`}>
                      <span>{sc.day(sub.launchTrial.day)}</span>
                      <span>{sc.day(sub.launchTrial.total)}</span>
                    </div>
                  </>
                )}
                {sub.otherTrialEnd && <p className={e.hint}>{sc.trialText(sub.otherTrialEnd)}</p>}
                {sub.pastDue && <p className={e.hint}>{sc.pastDue}</p>}
                {sub.hasBillingAccount ? (
                  <BillingButton />
                ) : (
                  <Link href={sc.subscribe.href} className={e.linkBtn}>
                    {sc.subscribe.label}
                  </Link>
                )}
              </section>
            )}

            <section className={`${shop.panel} ${e.boxPad}`} aria-labelledby="wanted-title">
              <div className={e.boxHeadFlat}>
                <h2 id="wanted-title" className={e.eyebrow}>
                  {c.wanted.title}
                </h2>
                {data.wanted.length > 0 && (
                  <Link href={`${WANTED_HREF}${wantedDashboardCopy.newAnchor.href}`} className={e.linkBtn}>
                    {c.wanted.add}
                  </Link>
                )}
              </div>
              {data.wanted.length === 0 ? (
                <div className={`${e.empty} ${e.emptyFlat}`}>
                  <p className={e.emptyText}>{c.wanted.empty}</p>
                  <Link href={`${WANTED_HREF}${wantedDashboardCopy.newAnchor.href}`} className={`${shop.btn} ${shop.btnLine}`}>
                    <EspaceIcon name="plus" />
                    {c.wanted.emptyCta}
                  </Link>
                </div>
              ) : (
                <ul className={e.wantedList}>
                  {data.wanted.map((w) => (
                    <li key={w.id}>
                      <Link href={WANTED_HREF} className={e.wantedRow}>
                        <span>{w.name}</span>
                        <span className={`${shop.badge} ${w.matches > 0 ? e.badgeGold : ''}`}>
                          {c.wanted.matches(w.matches)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

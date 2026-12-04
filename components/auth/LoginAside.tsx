/**
 * Panneau vert de la connexion. Les 3 dernières annonces actives ne sont
 * montrées qu'à partir de HOME_LISTINGS_THRESHOLD annonces actives ; en
 * dessous, seulement la phrase. Serveur uniquement (clé de service).
 */
import Image from 'next/image'
import { Link } from '@/i18n/navigation'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { logError } from '@/lib/logger'
import { getCopy } from '@/i18n/server'
import { getCardText, cardTitleIn } from '@/components/shop/card-text'
import {
  HOME_LISTINGS_THRESHOLD,
  listingCardColumns,
  toCard,
  type HomeListingCard,
} from '@/components/homepage/home-data'
import { countActiveListings } from '@/components/shop/shop-data'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { PUBLIC_LIST_STATUSES } from '@/lib/copy/listing-statuses'
import a from './auth.module.css'
import { getLabels } from '@/lib/i18n/labels'

const LOGIN_LISTINGS = 3

async function loadLoginListings(): Promise<HomeListingCard[]> {
  if ((await countActiveListings()) < HOME_LISTINGS_THRESHOLD) return []
  const { data, error } = await supabaseAdmin
    .from('listings')
    .select(listingCardColumns())
    .in('status', [...PUBLIC_LIST_STATUSES])
    .order('created_at', { ascending: false })
    .limit(LOGIN_LISTINGS)
  if (error) {
    logError('login.listings', error)
    return []
  }
  const labels = await getLabels()
  return (data ?? []).map((row) => toCard(row, labels.itemSpecLine))
}

export async function LoginAside() {
  const [cards, { loginCopy }, x] = await Promise.all([loadLoginListings(), getCopy('auth'), getCardText()])

  return (
    <aside className={`${a.aside} ${cards.length === 0 ? a.asideOnly : ''}`}>
      {cards.length > 0 && (
        <>
          <h2 className={`${a.eyebrow} ${a.asideEyebrow}`}>{loginCopy.aside.title}</h2>
          <ul className={a.news}>
            {cards.map((card) => (
              <li key={card.id}>
                <Link href={`/listing/${card.id}`} className={a.newsItem}>
                  <span className={a.newsMedia}>
                    {card.photoUrl ? (
                      <Image src={card.photoUrl} alt="" fill sizes="88px" />
                    ) : (
                      <FrameDrawing />
                    )}
                  </span>
                  <span className={a.newsText}>
                    <span className={a.newsTitle}>{cardTitleIn(card, x)}</span>
                    {card.calibre && <span className={a.newsSpec}>{card.calibre}</span>}
                  </span>
                  {/* Prix réservés aux membres validés (règle existante) : le visiteur n'est pas connecté. */}
                  <span className={a.newsPrice}>{x.priceHidden}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className={a.quote}>{loginCopy.aside.quote}</p>
    </aside>
  )
}

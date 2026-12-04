import { Link } from '@/i18n/navigation'
import { ContactBuyerButton } from '@/components/messages/ContactBuyerButton'
import { euros } from '@/lib/format'
import { useCopy } from '@/i18n/use-copy'
import { useLabels } from '@/lib/i18n/labels'
import { relativeDayIn, wantedCalibreIn } from './wanted-text'
import type { PublicWantedItem } from './wanted-data'
import s from '@/components/shop/shop.module.css'
import w from './wanted.module.css'
import { useLocale, useTranslations } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

interface WantedCardProps {
  item: PublicWantedItem
  /** Membre validé et abonné : peut répondre (même règle qu'avant). */
  isValidated: boolean
  isLoggedIn: boolean
}

/** "Namur, BE" : ville et code pays, jamais le nom du demandeur. */
function placeOf(item: PublicWantedItem) {
  return [item.city, item.country].filter(Boolean).join(', ')
}

export function WantedCard({ item, isValidated, isLoggedIn }: WantedCardProps) {
  const locale = useLocale() as AppLocale
  const c = useCopy('wanted').wantedPublicCopy
  const countryLabels = useCopy('home').countryLabels as Record<string, string>
  const { wantedTitle, wantedProductLine } = useLabels()
  const t = useTranslations('wanted') as unknown as Parameters<typeof relativeDayIn>[0]
  const wanted = { category: item.category, item_type: item.itemType, title: item.title, brand: item.brand, model: item.model }
  const title = wantedTitle(wanted)
  // Produit (bloc 13) : catégorie, type et marque ; monture : référence et calibre.
  const spec =
    wantedProductLine(wanted) ??
    [
      item.reference ? `${c.ref} ${item.reference}` : null,
      wantedCalibreIn(t, item.sizeLens, item.sizeBridge, item.sizeTemple),
    ]
      .filter(Boolean)
      .join(' · ')
  const place = placeOf(item)
  const placeLabel = item.city || (item.country ? countryLabels[item.country] ?? item.country : '')

  return (
    <article className={`${s.panel} ${w.item}`}>
      <div className={w.itemHead}>
        <span className={s.hint}>{relativeDayIn(t, item.createdAt, locale)}</span>
      </div>
      <div>
        <h2 className={w.itemTitle}>{title}</h2>
        {spec && <span className={w.itemSpec}>{spec}</span>}
      </div>
      {item.description && <p className={w.itemNote}>{item.description}</p>}
      <div className={w.itemFoot}>
        <span className={w.budget}>
          <span className={s.hint}>{c.budget}</span>
          <span className={w.budgetValue}>{item.maxPrice != null ? euros(Number(item.maxPrice), locale) : c.noBudget}</span>
        </span>
        {place && <span className={s.where}>{place}</span>}
        <div className={w.itemAction}>
          {/* Logique de réponse inchangée : propre recherche, membre validé, connecté, visiteur. */}
          {item.isOwn ? (
            <button type="button" disabled className={`${s.btn} ${s.btnLine} ${w.btnSm} ${s.btnBlock}`}>
              {c.own}
            </button>
          ) : isValidated ? (
            <ContactBuyerButton
              wantedItemId={item.id}
              buyerName={t('wantedPublicCopy.buyerLabel', { hasPlace: placeLabel ? 'yes' : 'other', place: placeLabel })}
              itemTitle={title}
              label={c.reply}
              className={`${s.btn} ${s.btnLine} ${w.btnSm} ${s.btnBlock}`}
            />
          ) : isLoggedIn ? (
            <button type="button" disabled className={`${s.btn} ${s.btnLine} ${w.btnSm} ${s.btnBlock}`}>
              {c.locked}
            </button>
          ) : (
            <Link href={c.login.href} className={`${s.btn} ${s.btnLine} ${w.btnSm} ${s.btnBlock}`}>
              {c.login.label}
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

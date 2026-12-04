import { Link } from '@/i18n/navigation'
import { FrameDrawing, FRAME_COLORS } from '@/components/brand/FrameDrawing'
import { euros } from '@/lib/format'
import { useCopy } from '@/i18n/use-copy'
import { useLabels } from '@/lib/i18n/labels'
import type { HomeWantedItem } from './home-data'
import { ChevronIcon } from './HomeIcons'
import s from './home.module.css'
import { useLocale } from 'next-intl'
import type { AppLocale } from '@/lib/i18n/locales'

interface HomeTilesProps {
  launch: boolean
  /** Recherches à lister ; vide = aperçu de formulaire (sous le seuil). */
  wanted: HomeWantedItem[]
}

export function HomeTiles({ launch, wanted }: HomeTilesProps) {
  const locale = useLocale() as AppLocale
  const { homeTiles, countryLabels } = useCopy('home')
  const L = useLabels()
  const placeOf = (item: { city: string | null; country: string | null }) =>
    item.city || (item.country ? (countryLabels as Record<string, string>)[item.country] ?? item.country : '')
  const lots = launch ? homeTiles.lots.launch : homeTiles.lots.active
  const { wantedLaunch: wl, wantedActive: wa } = homeTiles

  return (
    <section id="comment" className={`${s.bgB} ${s.tilesSec}`}>
      <div className={`${s.wl} ${s.tiles}`}>
        <Link href={homeTiles.unit.href} className={`${s.tile} ${s.tileD} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickGold}`}>{homeTiles.unit.kicker}</p>
          <h3 className={`${s.disp} ${s.dS} ${s.tileTitle}`}>{homeTiles.unit.title}</h3>
          <span className={`${s.tl} ${s.tileLink}`}>
            {homeTiles.unit.link}
            <ChevronIcon />
          </span>
          <span className={s.tileMedia}>
            <span className={s.frameFill}>
              <FrameDrawing shape="rect" color={FRAME_COLORS.black} label={homeTiles.unit.frameLabel} />
            </span>
          </span>
        </Link>

        <Link href={lots.href} className={`${s.tile} ${s.tileG} ${s.rv}`}>
          <p className={`${s.kick} ${s.kickPine}`}>{homeTiles.lots.kicker}</p>
          <h3 className={`${s.disp} ${s.dS} ${s.tileTitle}`}>{homeTiles.lots.title}</h3>
          <span className={`${s.tl} ${s.tileLink}`}>
            {lots.label}
            <ChevronIcon />
          </span>
          <span className={s.tileMedia} role="img" aria-label={homeTiles.lots.frameLabel}>
            <span className={s.shelf}>
              {(
                [
                  ['round', FRAME_COLORS.steel],
                  ['cat', FRAME_COLORS.burgundy],
                  ['club', FRAME_COLORS.tortoise],
                ] as const
              ).map(([shape, color]) => (
                <span key={shape}>
                  <span className={s.frameFill}>
                    <FrameDrawing shape={shape} color={color} />
                  </span>
                </span>
              ))}
            </span>
          </span>
        </Link>

        {wanted.length === 0 ? (
          <div className={`${s.tile} ${s.tileW} ${s.tileFull} ${s.wt} ${s.rv}`}>
            <div className={s.wtTxt}>
              <p className={s.kick}>{wl.kicker}</p>
              <h3 className={`${s.disp} ${s.dS} ${s.tileTitle}`}>{wl.title}</h3>
              <p className={`${s.muted} ${s.wtText}`}>{wl.text}</p>
              <Link href={wl.link.href} className={`${s.tl} ${s.wtLink}`}>
                {wl.link.label}
                <ChevronIcon />
              </Link>
            </div>
            {/* Aperçu non interactif d'une recherche. */}
            <div className={s.wtForm} aria-hidden="true">
              <span className={s.wtF}>
                <span className={s.wtL}>{wl.preview.brandLabel}</span>
                <span className={s.wtV}>{wl.preview.brandValue}</span>
              </span>
              <span className={s.wtRow}>
                <span className={s.wtF}>
                  <span className={s.wtL}>{wl.preview.calibreLabel}</span>
                  <span className={`${s.wtV} ${s.mono}`}>{wl.preview.calibreValue}</span>
                </span>
                <span className={s.wtF}>
                  <span className={s.wtL}>{wl.preview.budgetLabel}</span>
                  <span className={s.wtV}>{wl.preview.budgetValue}</span>
                </span>
              </span>
              <span className={`${s.pill} ${s.pillGold} ${s.wtButton}`}>{wl.preview.button}</span>
            </div>
          </div>
        ) : (
          <div className={`${s.tile} ${s.tileW} ${s.tileFull} ${s.wanted} ${s.rv}`}>
            <div className={s.wantedHead}>
              <div>
                <p className={s.kick}>{wa.kicker}</p>
                <h3 className={`${s.disp} ${s.dS} ${s.wantedTitle}`}>{wa.title}</h3>
              </div>
              <Link href={wa.all.href} className={s.tl}>
                {wa.all.label}
                <ChevronIcon />
              </Link>
            </div>
            <ul className={s.wantedList}>
              {wanted.map((item) => {
                const title = L.wantedTitle(item)
                const productLine = L.wantedProductLine(item)
                const where = placeOf(item)
                return (
                  <li key={item.id}>
                    <Link href={wa.itemHref} className={s.row}>
                      <span className={s.rowMain}>
                        <span className={s.rowTitle}>{title}</span>
                        {(productLine || item.reference) && <span className={s.pcS}>{productLine ?? item.reference}</span>}
                      </span>
                      {where && <span className={`${s.muted} ${s.rowWho}`}>{where}</span>}
                      <span className={s.rowMax}>
                        {item.maxPrice != null ? (
                          <>
                            {wa.upTo}
                            <b>{euros(Number(item.maxPrice), locale)}</b>
                          </>
                        ) : (
                          wa.noBudget
                        )}
                      </span>
                      <ChevronIcon className={s.rowChevron} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}

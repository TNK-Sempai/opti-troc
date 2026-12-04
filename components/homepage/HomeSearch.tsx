import { useCopy } from '@/i18n/use-copy'
import { SearchIcon } from './HomeIcons'
import s from './home.module.css'

/** Formulaire simple vers /shop?search=... (pas de suggestions instantanées). */
export function HomeSearch({ launch }: { launch: boolean }) {
  const { homeSearch } = useCopy('home')
  return (
    <section className={`${s.bgW} ${s.secS} ${s.c} ${s.searchSec}`}>
      <div className={s.w}>
        <h2 className={`${s.disp} ${s.dM} ${s.rv}`}>
          {homeSearch.title1}
          <br />
          {homeSearch.title2}
        </h2>
        <div className={`${s.searchWrap} ${s.rv}`}>
          <form role="search" action={homeSearch.action} method="get" className={s.sb}>
            <SearchIcon />
            <input
              type="search"
              name={homeSearch.param}
              aria-label={homeSearch.label}
              placeholder={homeSearch.placeholder}
              autoComplete="off"
            />
            <button type="submit" className={`${s.pill} ${s.pillInk} ${s.sbSubmit}`}>
              {homeSearch.submit}
            </button>
          </form>
        </div>
        {launch && <p className={`${s.hint} ${s.searchHint} ${s.rv}`}>{homeSearch.launchHint}</p>}
      </div>
    </section>
  )
}

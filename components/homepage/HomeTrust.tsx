import { useCopy } from '@/i18n/use-copy'
import { StrokeIcon } from './HomeIcons'
import s from './home.module.css'

export function HomeTrust() {
  const { homeTrust } = useCopy('home')
  return (
    <section className={`${s.bgB} ${s.sec} ${s.c}`}>
      <div className={s.w}>
        <h2 className={`${s.disp} ${s.dM} ${s.rv}`}>
          {homeTrust.title1}
          <br />
          {homeTrust.title2}
        </h2>
        <div className={`${s.g3} ${s.trustGrid}`}>
          {homeTrust.items.map((item) => (
            <div key={item.title} className={`${s.feat} ${s.rv}`}>
              <StrokeIcon path={item.icon} />
              <span className={s.featT}>{item.title}</span>
              <span className={s.muted}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

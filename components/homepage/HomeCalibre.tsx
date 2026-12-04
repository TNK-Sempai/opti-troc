import { CalibreDrawing } from '@/components/brand/CalibreDrawing'
import { useCopy } from '@/i18n/use-copy'
import s from './home.module.css'

export function HomeCalibre() {
  const { homeCalibre } = useCopy('home')
  return (
    <section className={`${s.bgD} ${s.sec} ${s.c} ${s.calibreSec}`}>
      <div className={s.w}>
        <p className={`${s.kick} ${s.kickGold} ${s.rv}`}>{homeCalibre.kicker}</p>
        <h2 className={`${s.disp} ${s.dL} ${s.calibreTitle} ${s.rv}`}>
          {homeCalibre.title1}
          <br />
          {homeCalibre.title2}
        </h2>
        <p className={`${s.lead} ${s.calibreLead} ${s.rv}`}>{homeCalibre.lead}</p>
        <div className={`${s.calibreDrawing} ${s.rvZ}`}>
          <CalibreDrawing lens={homeCalibre.lens} bridge={homeCalibre.bridge} temple={homeCalibre.temple} />
        </div>
      </div>
    </section>
  )
}

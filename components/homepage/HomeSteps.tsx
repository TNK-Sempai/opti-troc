import { useCopy } from '@/i18n/use-copy'
import s from './home.module.css'

/** Parcours en 3 étapes, affiché tant que le seuil des annonces n'est pas atteint. */
export function HomeSteps() {
  const { homeSteps } = useCopy('home')
  return (
    <section className={`${s.bgW} ${s.sec}`}>
      <div className={s.wl}>
        <div className={s.c}>
          <p className={`${s.kick} ${s.kickPine} ${s.rv}`}>{homeSteps.kicker}</p>
          <h2 className={`${s.disp} ${s.dM} ${s.stepsTitle} ${s.rv}`}>
            {homeSteps.title}
          </h2>
          <p className={`${s.lead} ${s.stepsLead} ${s.rv}`}>{homeSteps.lead}</p>
        </div>
        <ol className={s.steps}>
          {homeSteps.steps.map((step) => (
            <li key={step.n} className={`${s.step} ${s.rv}`}>
              <span className={s.stepN} aria-hidden="true">{step.n}</span>
              <span className={s.stepT}>{step.title}</span>
              <span className={s.muted}>{step.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

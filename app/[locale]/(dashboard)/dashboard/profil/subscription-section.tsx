import { Link } from '@/i18n/navigation'
import type { SubscriptionView } from '@/components/espace/subscription-view'
import { BillingButton } from '@/components/espace/BillingButton'
import { subscriptionCopy as c } from '@/lib/copy/espace'
import shop from '@/components/shop/shop.module.css'
import e from '@/components/espace/espace.module.css'

/** Formule, statut et dates réelles ; la facturation passe par le portail Stripe. */
export function SubscriptionSection({ sub }: { sub: SubscriptionView }) {
  const trial = sub.launchTrial
  return (
    <>
      <div className={e.planCard}>
        <span className={e.planCardText}>
          <span className={e.planEyebrow}>{c.currentPlan}</span>
          <span className={e.planBig}>{sub.planLabel}</span>
          {trial && <span className={e.planLine}>{c.launchLine(sub.launchFee, trial.total, trial.end)}</span>}
        </span>
        <span className={`${shop.badge} ${sub.tone === 'ok' || sub.tone === 'gold' ? e.planBadge : e.planBadgeMuted}`}>
          {sub.statusLabel}
        </span>
      </div>

      {trial && (
        <div className={`${shop.panel} ${e.boxPad}`}>
          <div
            className={`${e.bar} ${e.barLg}`}
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={trial.total}
            aria-valuenow={trial.day}
            aria-valuetext={c.dayOf(trial.day, trial.total)}
          >
            <div className={e.barFill} style={{ width: `${trial.percent}%` }} />
          </div>
          <div className={`${e.hint} ${e.barLegend}`}>
            <span>{c.start(trial.start)}</span>
            <span>{c.dayOf(trial.day, trial.total)}</span>
            <span>{c.annualOn(trial.end)}</span>
          </div>
        </div>
      )}

      {(sub.otherTrialEnd || sub.pastDue) && (
        <div className={`${shop.panel} ${e.boxPad}`}>
          {sub.otherTrialEnd && <p className={e.emptyText}>{c.trialText(sub.otherTrialEnd)}</p>}
          {sub.pastDue && <p className={e.emptyText}>{c.pastDue}</p>}
        </div>
      )}

      <div className={`${shop.panel} ${e.billing}`}>
        {sub.hasBillingAccount ? (
          <>
            <span className={e.hint}>{c.portalNote}</span>
            <BillingButton variant="line" />
          </>
        ) : (
          <Link href={c.subscribe.href} className={`${shop.btn} ${shop.btnGold}`}>
            {c.subscribe.label}
          </Link>
        )}
      </div>
    </>
  )
}

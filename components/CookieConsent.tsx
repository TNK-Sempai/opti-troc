'use client'

import { Suspense, useEffect, useId, useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { usePathname } from '@/i18n/navigation'
import {
  CONSENT_EVENT,
  FULL_CONSENT,
  NO_CONSENT,
  applyConsent,
  readConsent,
  trackPageView,
  type ConsentChoice,
} from '@/lib/analytics'
import { useCopy } from '@/i18n/use-copy'
import s from './cookie-consent.module.css'

/** page_view à chaque changement de page côté client (le premier part au chargement de GTM). */
function PageViewTracker() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  useEffect(() => {
    trackPageView()
  }, [pathname, searchParams])
  return null
}

/**
 * Bandeau cookies (bloc 15) : nécessaires (toujours actifs), mesure
 * d'audience et publicité. Tout accepter et Tout refuser ont le même poids
 * visuel. Aucun outil n'est chargé avant l'accord (lib/analytics.ts).
 */
export default function CookieConsent() {
  const { cookieBannerCopy: c } = useCopy('cookies')
  // open : bandeau affiché ; custom : panneau Personnaliser.
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState(false)
  const [draft, setDraft] = useState<ConsentChoice>(NO_CONSENT)
  const panelId = useId()

  useEffect(() => {
    const stored = readConsent()
    if (stored) {
      // Choix connu : appliqué sans être réécrit (GTM chargé s'il y a accord).
      applyConsent(stored, { save: false })
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(true)
    }
    // « Modifier mes préférences cookies » : le bandeau revient sans rechargement.
    const reopen = () => {
      setDraft(readConsent() ?? NO_CONSENT)
      setCustom(false)
      setOpen(true)
    }
    window.addEventListener(CONSENT_EVENT, reopen)
    return () => window.removeEventListener(CONSENT_EVENT, reopen)
  }, [])

  const choose = (choice: ConsentChoice) => {
    applyConsent(choice)
    setOpen(false)
    setCustom(false)
  }

  return (
    <>
      <Suspense fallback={null}>
        <PageViewTracker />
      </Suspense>

      {open && (
        <section className={s.banner} aria-label={c.label}>
          <div className={s.inner}>
            <div className={s.intro}>
              <p className={s.title}>{c.title}</p>
              <p className={s.text}>
                {c.text}{' '}
                <Link href={c.policyHref} className={s.link}>
                  {c.policy}
                </Link>
              </p>
            </div>

            {custom && (
              <ul className={s.categories} id={panelId}>
                <li className={s.category}>
                  <div>
                    <p className={s.catTitle}>{c.categories.necessary.title}</p>
                    <p className={s.catText}>{c.categories.necessary.text}</p>
                  </div>
                  <span className={s.always}>{c.alwaysOn}</span>
                </li>
                {(['analytics', 'ads'] as const).map((key) => (
                  <li key={key} className={s.category}>
                    <div>
                      <p className={s.catTitle} id={`${panelId}-${key}`}>
                        {c.categories[key].title}
                      </p>
                      <p className={s.catText}>{c.categories[key].text}</p>
                    </div>
                    <input
                      type="checkbox"
                      role="switch"
                      className={s.switch}
                      aria-labelledby={`${panelId}-${key}`}
                      checked={draft[key]}
                      onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.checked }))}
                    />
                  </li>
                ))}
              </ul>
            )}

            <div className={s.actions}>
              {custom ? (
                <button type="button" className={`${s.btn} ${s.btnLine}`} onClick={() => choose(draft)}>
                  {c.save}
                </button>
              ) : (
                <button type="button" className={`${s.btn} ${s.btnLine}`} onClick={() => setCustom(true)}>
                  {c.customize}
                </button>
              )}
              <button type="button" className={s.btn} onClick={() => choose(NO_CONSENT)}>
                {c.refuseAll}
              </button>
              <button type="button" className={s.btn} onClick={() => choose(FULL_CONSENT)}>
                {c.acceptAll}
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}

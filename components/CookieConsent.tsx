'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'
import { CONSENT_EVENT, CONSENT_KEY, GA_ID, revokeAnalytics, setAnalyticsEnabled } from '@/lib/analytics'

export default function CookieConsent() {
  const [consent, setConsent] = useState<boolean | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (stored) setConsent(stored === 'accepted')
    // « Modifier mes préférences cookies » : le bandeau réapparaît sans rechargement.
    const reopen = () => setConsent(null)
    window.addEventListener(CONSENT_EVENT, reopen)
    return () => window.removeEventListener(CONSENT_EVENT, reopen)
  }, [])

  const acceptCookies = () => {
    localStorage.setItem(CONSENT_KEY, 'accepted')
    setAnalyticsEnabled(true)
    setConsent(true)
  }

  const refuseCookies = () => {
    localStorage.setItem(CONSENT_KEY, 'refused')
    // Retrait après acceptation : GA4 coupé, cookies _ga supprimés, utm effacés.
    revokeAnalytics()
    setConsent(false)
  }

  return (
    <>
      {/* GA4 chargé UNIQUEMENT si accepté */}
      {consent === true && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_ID}');
            `}
          </Script>
        </>
      )}

      {/* Bannière */}
      {consent === null && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-black text-white p-4 text-sm">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row gap-4 items-center justify-between">
            <p>
              Nous utilisons des cookies à des fins de mesure d’audience.
              Vous pouvez accepter ou refuser.
            </p>

            <div className="flex gap-2">
              <button
                onClick={refuseCookies}
                className="border border-white px-4 py-2"
              >
                Refuser
              </button>
              <button
                onClick={acceptCookies}
                className="bg-white text-black px-4 py-2"
              >
                Accepter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

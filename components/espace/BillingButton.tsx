'use client'

import { useState } from 'react'
import { subscriptionCopy as c } from '@/lib/copy/espace'
import shop from '@/components/shop/shop.module.css'
import e from './espace.module.css'

/**
 * Ouvre le portail de facturation Stripe : même appel que
 * components/subscription/ManageBillingButton.tsx, au style de l'espace.
 */
export function BillingButton({ variant = 'link', label = c.manage }: { variant?: 'link' | 'line' | 'gold'; label?: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function openPortal() {
    if (loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/stripe/customer-portal', { method: 'POST', credentials: 'include' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || c.portalError)
      // URL externe (billing.stripe.com) : navigation hors app.
      if (data.url) window.location.href = data.url
    } catch (err) {
      console.error('[BillingButton] Ouverture du portail impossible', {
        message: err instanceof Error ? err.message : String(err),
      })
      setError(err instanceof Error ? err.message : c.portalError)
      setLoading(false)
    }
  }

  const className =
    variant === 'link'
      ? e.linkBtn
      : `${shop.btn} ${shop.btnSm} ${variant === 'gold' ? shop.btnGold : shop.btnLine}`

  return (
    <span>
      <button type="button" className={className} onClick={openPortal} disabled={loading} aria-busy={loading}>
        {loading ? c.opening : label}
      </button>
      {error && (
        <span className={e.billingError} role="alert">
          {error}
        </span>
      )}
    </span>
  )
}

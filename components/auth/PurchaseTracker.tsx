'use client'

import { useEffect } from 'react'
import { track } from '@/lib/analytics'

/**
 * Événement purchase (bloc 14), au retour de Stripe une fois l'abonnement
 * enregistré. Une seule fois par session de paiement (rechargement compris).
 * Sans consentement, track() ne fait rien.
 */
export function PurchaseTracker({ transactionId, value, plan }: { transactionId: string; value: number; plan: string }) {
  useEffect(() => {
    const key = `opti-troc:purchase:${transactionId}`
    try {
      if (window.sessionStorage.getItem(key)) return
      window.sessionStorage.setItem(key, '1')
    } catch {
      // Stockage indisponible : GA4 dédoublonne déjà par transaction_id.
    }
    track('purchase', { transaction_id: transactionId, value, currency: 'EUR', plan })
  }, [transactionId, value, plan])
  return null
}

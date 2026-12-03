'use client'

import { useEffect } from 'react'
import { PURCHASE_EVENT_ID_KEY, newEventId, track } from '@/lib/analytics'

/**
 * Événement purchase, au retour de Stripe une fois l'abonnement enregistré.
 * Une seule fois par session de paiement (rechargement compris). event_id :
 * celui envoyé au webhook par la session Checkout (Subscribe côté Meta),
 * gardé dans l'onglet avant le départ vers Stripe. Sans consentement,
 * track() ne pousse rien.
 */
export function PurchaseTracker({ transactionId, value }: { transactionId: string; value: number }) {
  useEffect(() => {
    const key = `opti-troc:purchase:${transactionId}`
    let eventId: string | null = null
    try {
      if (window.sessionStorage.getItem(key)) return
      window.sessionStorage.setItem(key, '1')
      eventId = window.sessionStorage.getItem(PURCHASE_EVENT_ID_KEY)
      window.sessionStorage.removeItem(PURCHASE_EVENT_ID_KEY)
    } catch {
      // Stockage indisponible : event_id neuf, sans dédoublonnage côté Meta.
    }
    track('purchase', { value, currency: 'EUR' }, eventId ?? newEventId())
  }, [transactionId, value])
  return null
}

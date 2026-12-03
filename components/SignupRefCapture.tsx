'use client'

import { useEffect } from 'react'
import { SIGNUP_REF_PARAM, SIGNUP_REF_STORAGE_KEY, isSignupRef } from '@/lib/signup-ref'

/**
 * Arrivée avec ?ref=<source connue> (QR code du salon) : la source est gardée
 * dans le sessionStorage de l'onglet (aucun cookie), puis le paramètre est
 * retiré de l'adresse. Les autres paramètres (utm_*) restent. Une source
 * inconnue est ignorée et laissée telle quelle.
 */
export function SignupRefCapture() {
  useEffect(() => {
    const url = new URL(window.location.href)
    const ref = url.searchParams.get(SIGNUP_REF_PARAM)
    if (!isSignupRef(ref)) return
    try {
      window.sessionStorage.setItem(SIGNUP_REF_STORAGE_KEY, ref)
    } catch {
      // Stockage indisponible (navigation privée stricte) : on n'insiste pas.
    }
    // Après l'initialisation du routeur Next.js (qui réécrit l'adresse au
    // premier rendu) ; history natif, pris en charge sans recharger la page.
    const timer = window.setTimeout(() => {
      const current = new URL(window.location.href)
      if (current.searchParams.get(SIGNUP_REF_PARAM) !== ref) return
      current.searchParams.delete(SIGNUP_REF_PARAM)
      // État null : Next.js traite l'appel comme externe et adopte la nouvelle adresse.
      window.history.replaceState(null, '', `${current.pathname}${current.search}${current.hash}`)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  return null
}

/** Source gardée pour cet onglet, ou null. */
export function readSignupRef(): string | null {
  try {
    const value = window.sessionStorage.getItem(SIGNUP_REF_STORAGE_KEY)
    return isSignupRef(value) ? value : null
  } catch {
    return null
  }
}

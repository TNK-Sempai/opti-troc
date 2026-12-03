/**
 * Mesure d'audience (bloc 14) : point unique pour envoyer un événement GA4.
 * Ne fait rien sans consentement (bandeau cookies, clé cookie_consent) ni
 * côté serveur. GA4 lui-même n'est chargé qu'après acceptation
 * (components/CookieConsent.tsx).
 */

export const GA_ID = 'G-35NBENEDXF'

/** Clé du choix du bandeau (localStorage) : 'accepted' ou 'refused'. */
export const CONSENT_KEY = 'cookie_consent'

/** Événement qui rouvre le bandeau (lien « Modifier mes préférences cookies »). */
export const CONSENT_EVENT = 'opti-troc:cookie-preferences'

/** Paramètres d'arrivée gardés pour l'inscription (sessionStorage, pas de cookie). */
export const UTM_STORAGE_KEY = 'opti-troc:utm'
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const

type Params = Record<string, string | number | boolean | undefined | null>

export interface AnalyticsEvents {
  /** Compte créé (inscription), avec la source ?ref= et les utm. */
  sign_up: { method: 'email'; signup_ref?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string; utm_term?: string; utm_content?: string }
  /** Dossier professionnel envoyé. */
  generate_lead: { lead_type: 'dossier' }
  /** Abonnement payé (retour de Stripe). */
  purchase: { transaction_id: string; value: number; currency: 'EUR'; plan: string }
  /** Annonce publiée, avec sa catégorie (monture, lot, accessoire...). */
  publish_listing: { category: string }
  /** Premier message à un vendeur depuis une fiche. */
  contact_seller: { listing_id: string }
  /** Recherche publiée, avec sa catégorie. */
  publish_search: { category: string }
  /** Formulaire de contact envoyé (événement existant). */
  contact_click: { event_category: string; event_label: string }
}

interface GtagWindow extends Window {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}

/** Le visiteur a accepté la mesure d'audience. */
export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(CONSENT_KEY) === 'accepted'
  } catch {
    return false
  }
}

/**
 * Envoie un événement. Sans consentement : rien. Si GA4 n'est pas encore
 * chargé, l'événement attend dans la file dataLayer (même mécanisme que gtag).
 */
export function track<K extends keyof AnalyticsEvents>(name: K, params: AnalyticsEvents[K]): void {
  if (!hasAnalyticsConsent()) return
  const w = window as GtagWindow
  w.dataLayer = w.dataLayer || []
  if (!w.gtag) {
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments)
    }
  }
  const clean: Params = {}
  for (const [k, v] of Object.entries(params as Params)) if (v !== undefined && v !== null && v !== '') clean[k] = v
  w.gtag('event', name, clean)

  // Emplacement réservé (non actif) : pixel Meta et Google Ads, derrière le
  // même consentement que GA4. À brancher seulement après mise à jour du
  // bandeau et de la politique des cookies.
  // if (w.fbq) w.fbq('trackCustom', name, clean)
  // if (name === 'purchase') w.gtag('event', 'conversion', { send_to: 'AW-XXXXXXXXX/XXXXXXXX', ...clean })
}

type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>

/** utm de l'arrivée gardés en mémoire (navigation interne), sans rien écrire. */
let utmInMemory: Utm = {}

/**
 * Garde les utm de l'arrivée : en mémoire toujours, dans le sessionStorage
 * seulement si la mesure est acceptée (aucun stockage avant consentement).
 */
export function rememberUtm(utm: Utm): void {
  if (Object.keys(utm).length === 0) return
  utmInMemory = utm
  if (!hasAnalyticsConsent()) return
  try {
    window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utm))
  } catch {
    // Stockage indisponible : la mémoire suffit.
  }
}

/** utm de l'arrivée (mémoire, sinon sessionStorage). */
export function readUtm(): Utm {
  if (typeof window === 'undefined') return {}
  if (Object.keys(utmInMemory).length > 0) return utmInMemory
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const out: Utm = {}
    for (const key of UTM_KEYS) {
      const v = parsed[key]
      if (typeof v === 'string' && v) out[key] = v.slice(0, 100)
    }
    return out
  } catch {
    return {}
  }
}

/** Active ou coupe GA4 dans la page (drapeau officiel ga-disable-<ID>). */
export function setAnalyticsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  ;(window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = !enabled
}

/** Supprime les cookies _ga et _ga_<id>, sur l'hôte et ses domaines parents. */
function deleteGaCookies(): void {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim())
    .filter((n): n is string => !!n && (n === '_ga' || n.startsWith('_ga_')))
  if (names.length === 0) return
  const host = window.location.hostname
  const parts = host.split('.')
  const domains: (string | null)[] = [null, host, `.${host}`]
  for (let i = 1; i < parts.length - 1; i++) domains.push(`.${parts.slice(i).join('.')}`)
  for (const name of names) {
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}

/**
 * Retrait du consentement, sans recharger la page : GA4 s'arrête tout de
 * suite, ses cookies sont supprimés et les utm gardés sont effacés.
 */
export function revokeAnalytics(): void {
  if (typeof window === 'undefined') return
  setAnalyticsEnabled(false)
  deleteGaCookies()
  utmInMemory = {}
  try {
    window.sessionStorage.removeItem(UTM_STORAGE_KEY)
  } catch {
    // Stockage indisponible : rien à effacer.
  }
}

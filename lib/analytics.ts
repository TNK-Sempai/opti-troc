/**
 * Mesure d'audience et publicité (bloc 15), côté navigateur.
 *
 * - Google Tag Manager est le seul outil chargé par le code, et seulement
 *   après l'accord à au moins une catégorie du bandeau. GA4 et, plus tard, le
 *   pixel Meta sont configurés dans GTM (docs/gtm-setup.md).
 * - Consent Mode v2 : tout est refusé par défaut, avant le chargement de GTM,
 *   puis mis à jour à chaque choix.
 * - Les événements sont poussés dans window.dataLayer sous une forme fixe,
 *   lue telle quelle par GTM : { event, event_id, value?, currency?, category? }.
 *   Jamais d'e-mail, de nom, de téléphone ni de numéro de TVA.
 * - Sans NEXT_PUBLIC_GTM_ID, rien n'est chargé ni poussé.
 */

import { ADS_CONSENT_COOKIE, ADS_CONSENT_MAX_AGE } from '@/lib/consent'

/** Conteneur GTM. Vide : aucun outil chargé. */
export const GTM_ID = (process.env.NEXT_PUBLIC_GTM_ID ?? '').trim()

/**
 * Flux GA4 du conteneur. Sert seulement à l'interrupteur officiel
 * ga-disable-<ID> lors d'un retrait : GA4 lui-même est configuré dans GTM.
 */
const GA_MEASUREMENT_ID = 'G-35NBENEDXF'

/** Clé du choix du bandeau (localStorage). */
export const CONSENT_KEY = 'cookie_consent'

/** Événement qui rouvre le bandeau (lien « Modifier mes préférences cookies »). */
export const CONSENT_EVENT = 'opti-troc:cookie-preferences'

/**
 * event_id de purchase, gardé dans l'onglet (sessionStorage) entre le départ
 * vers Stripe et le retour : le webhook envoie Subscribe avec le même.
 */
export const PURCHASE_EVENT_ID_KEY = 'opti-troc:purchase-event-id'

/** Choix du bandeau, en plus des cookies nécessaires (toujours actifs). */
export interface ConsentChoice {
  /** Mesure d'audience : analytics_storage. */
  analytics: boolean
  /** Publicité : ad_storage, ad_user_data, ad_personalization. */
  ads: boolean
}

export const NO_CONSENT: ConsentChoice = { analytics: false, ads: false }
export const FULL_CONSENT: ConsentChoice = { analytics: true, ads: true }

/**
 * Choix enregistré, ou null si le visiteur n'a pas encore répondu.
 * Ancien format (une seule catégorie) : 'accepted' vaut mesure d'audience
 * seulement, 'refused' vaut tout refusé.
 */
export function readConsent(): ConsentChoice | null {
  if (typeof window === 'undefined') return null
  let raw: string | null
  try {
    raw = window.localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  if (raw === 'accepted') return { analytics: true, ads: false }
  if (raw === 'refused') return { ...NO_CONSENT }
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentChoice> & { v?: number }
    if (parsed && parsed.v === 2) return { analytics: parsed.analytics === true, ads: parsed.ads === true }
  } catch {
    // Valeur illisible : le bandeau est reposé.
  }
  return null
}

function storeConsent(choice: ConsentChoice): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: 2, ...choice }))
  } catch {
    // Stockage indisponible : le choix vaut pour cette page seulement.
  }
}

/** Noms d'événements exacts, lus par le déclencheur GTM. */
export type AnalyticsEvent =
  | 'page_view'
  | 'sign_up'
  | 'generate_lead'
  | 'purchase'
  | 'publish_listing'
  | 'contact_seller'
  | 'publish_search'

export interface AnalyticsParams {
  value?: number
  currency?: 'EUR'
  category?: string
}

/**
 * Catégories servies par chaque événement : il n'est poussé que si l'une
 * d'elles est acceptée. Les conversions servent aussi la publicité (pixel
 * Meta : PageView, CompleteRegistration, Lead, Subscribe).
 */
const EVENT_PURPOSES: Record<AnalyticsEvent, (keyof ConsentChoice)[]> = {
  page_view: ['analytics', 'ads'],
  sign_up: ['analytics', 'ads'],
  generate_lead: ['analytics', 'ads'],
  purchase: ['analytics', 'ads'],
  publish_listing: ['analytics'],
  contact_seller: ['analytics'],
  publish_search: ['analytics'],
}

interface TagWindow extends Window {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  fbq?: (...args: unknown[]) => void
}

/** Choix en vigueur dans cette page (null tant que rien n'est appliqué). */
let current: ConsentChoice | null = null
let defaultSent = false
let gtmInjected = false
let lastPageView: string | null = null

/** Identifiant unique d'événement (uuid v4), partagé avec la Conversions API. */
export function newEventId(): string {
  const c = typeof crypto !== 'undefined' ? crypto : undefined
  if (c?.randomUUID) return c.randomUUID()
  const bytes = new Uint8Array(16)
  if (c?.getRandomValues) c.getRandomValues(bytes)
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function tagWindow(): TagWindow {
  const w = window as TagWindow
  w.dataLayer = w.dataLayer || []
  if (!w.gtag) {
    w.gtag = function gtag() {
      // Même forme que le gtag officiel : GTM lit l'objet arguments.
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments)
    }
  }
  return w
}

const granted = (on: boolean) => (on ? 'granted' : 'denied')

function consentState(choice: ConsentChoice) {
  return {
    analytics_storage: granted(choice.analytics),
    ad_storage: granted(choice.ads),
    ad_user_data: granted(choice.ads),
    ad_personalization: granted(choice.ads),
  }
}

/** Consent Mode v2 : tout refusé par défaut, posé avant tout chargement de GTM. */
function ensureConsentDefault(w: TagWindow): void {
  if (defaultSent) return
  defaultSent = true
  w.gtag!('consent', 'default', consentState(NO_CONSENT))
}

/** Le visiteur a accepté au moins une des catégories servies par l'événement. */
function allows(name: AnalyticsEvent): boolean {
  if (!current) return false
  return EVENT_PURPOSES[name].some((purpose) => current![purpose])
}

/**
 * Pousse un événement dans le dataLayer et renvoie son event_id (null si rien
 * n'est poussé). Passer eventId pour réutiliser celui envoyé au serveur
 * (Conversions API de Meta), qui permet le dédoublonnage.
 */
export function track(name: AnalyticsEvent, params: AnalyticsParams = {}, eventId?: string): string | null {
  if (typeof window === 'undefined' || !GTM_ID || !allows(name)) return null
  const id = eventId ?? newEventId()
  const payload: Record<string, string | number> = { event: name, event_id: id }
  if (typeof params.value === 'number' && Number.isFinite(params.value)) payload.value = params.value
  if (params.currency) payload.currency = params.currency
  if (params.category) payload.category = params.category
  tagWindow().dataLayer!.push(payload)
  return id
}

/** Paramètres retirés de la clé de page : leur disparition n'est pas une navigation. */
const IGNORED_PARAMS = ['ref', 'gclid', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']

function pageKey(): string {
  const url = new URL(window.location.href)
  for (const key of IGNORED_PARAMS) url.searchParams.delete(key)
  url.searchParams.sort()
  return `${url.pathname}?${url.searchParams.toString()}`
}

/**
 * page_view (la vue de page automatique est désactivée dans GTM) : une fois
 * juste après le chargement de GTM, puis une par changement de page côté
 * client. Une même page n'est jamais comptée deux fois de suite.
 */
export function trackPageView(): void {
  if (!gtmInjected) return
  const key = pageKey()
  if (key === lastPageView) return
  if (track('page_view')) lastPageView = key
}

/** Charge GTM, une seule fois par page. */
function injectGtm(w: TagWindow): void {
  if (gtmInjected || !GTM_ID) return
  gtmInjected = true
  w.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.async = true
  script.id = 'gtm-loader'
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`
  document.head.appendChild(script)
  trackPageView()
}

/** Supprime les cookies dont le nom correspond, sur l'hôte et ses domaines parents. */
function deleteCookies(match: (name: string) => boolean): void {
  const names = document.cookie
    .split(';')
    .map((c) => c.split('=')[0]?.trim())
    .filter((n): n is string => !!n && match(n))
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

function setAdsCookie(on: boolean): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = on
    ? `${ADS_CONSENT_COOKIE}=1; Max-Age=${ADS_CONSENT_MAX_AGE}; path=/; SameSite=Lax${secure}`
    : `${ADS_CONSENT_COOKIE}=; Max-Age=0; path=/; SameSite=Lax${secure}`
}

/**
 * Applique un choix dans la page, sans rechargement : Consent Mode, cookie
 * ot_ads pour le serveur, chargement de GTM si une catégorie est acceptée.
 * Un retrait coupe immédiatement : consentement repassé à denied, GA4 arrêté
 * (ga-disable), cookies _ga*, _gcl_*, _fbp et _fbc supprimés.
 * save : enregistre aussi le choix (false au rechargement d'un choix connu).
 */
export function applyConsent(choice: ConsentChoice, { save = true }: { save?: boolean } = {}): void {
  if (typeof window === 'undefined') return
  if (save) storeConsent(choice)
  current = { ...choice }
  setAdsCookie(choice.ads)

  if (!choice.analytics) deleteCookies((n) => n === '_ga' || n.startsWith('_ga_'))
  if (!choice.ads) deleteCookies((n) => n.startsWith('_gcl_') || n === '_fbp' || n === '_fbc')

  if (!GTM_ID) return
  const w = tagWindow()
  ;(w as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = !choice.analytics
  ensureConsentDefault(w)
  w.gtag!('consent', 'update', consentState(choice))
  if (w.fbq) w.fbq('consent', choice.ads ? 'grant' : 'revoke')
  if (choice.analytics || choice.ads) injectGtm(w)
}

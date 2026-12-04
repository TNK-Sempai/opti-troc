/**
 * Mesure d'audience et publicité (bloc 15), côté navigateur.
 *
 * - Google Tag Manager est le seul outil chargé par le code, et seulement
 *   après l'accord à au moins une catégorie du bandeau. GA4 et, plus tard, le
 *   pixel Meta sont configurés dans GTM (docs/gtm-setup.md).
 * - Consent Mode v2 : tout est refusé par défaut, avant le chargement de GTM,
 *   puis mis à jour à chaque choix.
 * - Les événements sont poussés dans window.dataLayer sous une forme fixe,
 *   lue telle quelle par GTM : { event, event_id, language, value?, currency?, category? }.
 *   language : langue de la page (fr, nl, en), lue sur <html lang>.
 *   Jamais d'e-mail, de nom, de téléphone ni de numéro de TVA.
 * - Sans NEXT_PUBLIC_GTM_ID, rien n'est chargé ni poussé.
 */

import { ADS_CONSENT_COOKIE, ADS_CONSENT_MAX_AGE, CONSENT_LIFETIME } from '@/lib/consent'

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

/** Date du choix en vigueur (ms), pour borner la durée du cookie ot_ads. */
let consentAt: number | null = null

/** Choix et sa date, tels qu'enregistrés (sans contrôle d'expiration). */
function parseStoredConsent(raw: string): { choice: ConsentChoice; at: number | null } | null {
  if (raw === 'accepted') return { choice: { analytics: true, ads: false }, at: null }
  if (raw === 'refused') return { choice: { ...NO_CONSENT }, at: null }
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentChoice> & { v?: number; at?: unknown }
    if (parsed && parsed.v === 2) {
      const at = typeof parsed.at === 'number' && Number.isFinite(parsed.at) ? parsed.at : null
      return { choice: { analytics: parsed.analytics === true, ads: parsed.ads === true }, at }
    }
  } catch {
    // Valeur illisible : le bandeau est reposé.
  }
  return null
}

function storeConsent(choice: ConsentChoice, at: number = Date.now()): void {
  consentAt = at
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: 2, ...choice, at }))
  } catch {
    // Stockage indisponible : le choix vaut pour cette page seulement.
  }
}

/**
 * Choix enregistré, ou null si le visiteur n'a pas encore répondu ou si son
 * choix a plus de 6 mois (CONSENT_LIFETIME) : il est alors effacé, avec les
 * cookies de mesure et ot_ads, et le bandeau revient.
 * Ancien format (une seule catégorie) : 'accepted' vaut mesure d'audience
 * seulement, 'refused' vaut tout refusé. Un choix sans date (ancien format ou
 * enregistré avant l'expiration) est daté du jour au premier passage.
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
  const stored = parseStoredConsent(raw)
  if (!stored) return null

  if (stored.at === null) {
    storeConsent(stored.choice)
    return stored.choice
  }
  if (Date.now() - stored.at > CONSENT_LIFETIME * 1000) {
    try {
      window.localStorage.removeItem(CONSENT_KEY)
    } catch {
      // Stockage indisponible : rien à effacer.
    }
    consentAt = null
    setAdsCookie(false)
    deleteCookies(isMeasurementCookie)
    return null
  }
  consentAt = stored.at
  return stored.choice
}

/** Noms d'événements exacts, lus par le déclencheur GTM. */
export type AnalyticsEvent =
  | 'page_view'
  | 'ads_page_view'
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
  // Rattrapage de la page en cours pour la publicité seule (voir catchUpPageView).
  ads_page_view: ['ads'],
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
/** Catégories acceptées quand la page en cours a été comptée (page_view ou rattrapage). */
let pageSeen: { page: string; analytics: boolean; ads: boolean } | null = null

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
  const payload: Record<string, string | number> = { event: name, event_id: id, language: pageLanguage() }
  if (typeof params.value === 'number' && Number.isFinite(params.value)) payload.value = params.value
  if (params.currency) payload.currency = params.currency
  if (params.category) payload.category = params.category
  tagWindow().dataLayer!.push(payload)
  return id
}

/** Langue de la page (attribut lang de <html>, posé par le layout racine). */
function pageLanguage(): string {
  return document.documentElement.lang || 'fr'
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
  if (track('page_view')) {
    lastPageView = key
    pageSeen = { page: key, analytics: !!current?.analytics, ads: !!current?.ads }
  }
}

/**
 * Le visiteur accepte une catégorie alors que GTM tourne déjà sur la page :
 * le page_view de cette page a été traité avec l'ancien consentement, et les
 * outils qui viennent d'être autorisés ne l'ont pas vu. On le renvoie après
 * le consent update, seulement pour une catégorie qui n'a pas encore vu la
 * page (pageSeen) : une seule fois par page, et jamais après un simple
 * réenregistrement, un refus ou un retrait suivi d'un nouvel accord.
 * - mesure d'audience acquise : nouveau page_view (vu par GA4 et la publicité) ;
 * - publicité seule acquise : ads_page_view, pour ne pas compter la page
 *   deux fois dans GA4.
 * Au premier accord de la page, GTM n'est pas encore chargé : le page_view
 * normal part juste après le consent update (injectGtm), rien à rattraper.
 */
function catchUpPageView(choice: ConsentChoice): void {
  const page = pageKey()
  if (!pageSeen || pageSeen.page !== page || lastPageView !== page) return
  const gainedAnalytics = choice.analytics && !pageSeen.analytics
  const gainedAds = choice.ads && !pageSeen.ads
  if (gainedAnalytics) {
    if (track('page_view')) pageSeen = { page, analytics: true, ads: pageSeen.ads || choice.ads }
  } else if (gainedAds) {
    if (track('ads_page_view')) pageSeen = { ...pageSeen, ads: true }
  }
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

const isAnalyticsCookie = (n: string) => n === '_ga' || n.startsWith('_ga_')
const isAdsCookie = (n: string) => n.startsWith('_gcl_') || n === '_fbp' || n === '_fbc'
const isMeasurementCookie = (n: string) => isAnalyticsCookie(n) || isAdsCookie(n)

/** ot_ads : jamais plus long que le choix qui l'a posé (6 mois à partir de sa date). */
function setAdsCookie(on: boolean): void {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  const remaining = consentAt === null
    ? ADS_CONSENT_MAX_AGE
    : Math.floor((consentAt + CONSENT_LIFETIME * 1000 - Date.now()) / 1000)
  const maxAge = Math.max(0, Math.min(ADS_CONSENT_MAX_AGE, remaining))
  document.cookie = on && maxAge > 0
    ? `${ADS_CONSENT_COOKIE}=1; Max-Age=${maxAge}; path=/; SameSite=Lax${secure}`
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

  if (!choice.analytics) deleteCookies(isAnalyticsCookie)
  if (!choice.ads) deleteCookies(isAdsCookie)

  if (!GTM_ID) return
  const w = tagWindow()
  ;(w as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = !choice.analytics
  ensureConsentDefault(w)
  w.gtag!('consent', 'update', consentState(choice))
  if (w.fbq) w.fbq('consent', choice.ads ? 'grant' : 'revoke')
  const gtmAlreadyLoaded = gtmInjected
  if (choice.analytics || choice.ads) injectGtm(w)
  // Choix enregistré depuis le bandeau, GTM déjà actif sur la page.
  if (save && gtmAlreadyLoaded) catchUpPageView(choice)
}

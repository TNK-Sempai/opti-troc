/**
 * Meta Conversions API (bloc 15), côté serveur seulement.
 *
 * Envoie Lead (dossier envoyé), CompleteRegistration (compte créé) et
 * Subscribe (abonnement payé), avec le même event_id que l'événement
 * navigateur correspondant (generate_lead, sign_up, purchase) pour que Meta
 * dédoublonne.
 *
 * Ne fait rien si NEXT_PUBLIC_META_PIXEL_ID ou META_CAPI_ACCESS_TOKEN est
 * vide, ni sans le cookie de consentement Publicité (ot_ads). Jamais
 * bloquant : une erreur est journalisée et l'action continue.
 */

import { createHash, randomUUID } from 'crypto'
import { cookies, headers } from 'next/headers'
import { ADS_CONSENT_COOKIE, isEventId } from '@/lib/consent'
import { getClientIp } from '@/lib/rate-limit'

const GRAPH_API_VERSION = 'v23.0'
const TIMEOUT_MS = 5000

export type MetaEventName = 'Lead' | 'CompleteRegistration' | 'Subscribe'

/** Contexte navigateur de l'événement, lu dans la requête. */
export interface MetaContext {
  ip?: string
  userAgent?: string
  fbp?: string
  fbc?: string
  sourceUrl?: string
}

export interface MetaEvent {
  name: MetaEventName
  eventId: string
  email?: string | null
  phone?: string | null
  /** Pays du compte (FR, BE, NL, LU) : indicatif pour un numéro sans préfixe. */
  country?: string | null
  value?: number
  currency?: string
}

function config() {
  const pixelId = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '').trim()
  const token = (process.env.META_CAPI_ACCESS_TOKEN ?? '').trim()
  const testCode = (process.env.META_CAPI_TEST_EVENT_CODE ?? '').trim()
  return pixelId && token ? { pixelId, token, testCode } : null
}

export function isMetaCapiEnabled(): boolean {
  return config() !== null
}

/** event_id reçu du navigateur ; un uuid neuf s'il est absent ou mal formé. */
export function safeEventId(value: unknown): string {
  return isEventId(value) ? value : randomUUID()
}

/**
 * Contexte de la requête en cours (Server Action ou route), ou null si la
 * Conversions API n'est pas configurée ou si la Publicité n'est pas acceptée.
 * À appeler pendant la requête, avant after(). event : nom de l'événement
 * prévu, pour le log d'abandon (aucune donnée personnelle n'est journalisée).
 */
export async function metaRequestContext(event: MetaEventName): Promise<MetaContext | null> {
  if (!isMetaCapiEnabled()) {
    console.info('[meta-capi] Envoi ignoré : configuration absente', { event })
    return null
  }
  const jar = await cookies()
  if (jar.get(ADS_CONSENT_COOKIE)?.value !== '1') {
    console.info("[meta-capi] Envoi ignoré : pas d'accord Publicité (ot_ads)", { event })
    return null
  }
  const h = await headers()
  const ip = getClientIp(h)
  return {
    ip: ip !== 'unknown' ? ip : undefined,
    userAgent: h.get('user-agent') ?? undefined,
    fbp: jar.get('_fbp')?.value,
    fbc: jar.get('_fbc')?.value,
    sourceUrl: h.get('referer') ?? undefined,
  }
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')

function normalizeEmail(email: string): string | null {
  const e = email.trim().toLowerCase()
  return e.includes('@') ? e : null
}

const DIAL_CODES: Record<string, string> = { FR: '33', BE: '32', NL: '31', LU: '352' }

/** Chiffres seuls, avec indicatif pays, sans zéro initial (format Meta). */
function normalizePhone(phone: string, country?: string | null): string | null {
  const raw = phone.trim()
  let digits = raw.replace(/\D/g, '')
  if (!digits) return null
  if (raw.startsWith('+')) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  const dial = country ? DIAL_CODES[country.toUpperCase()] : undefined
  if (digits.startsWith('0') && dial) digits = dial + digits.replace(/^0+/, '')
  return digits
}

/** Envoie un événement. Ne lève jamais. */
export async function sendMetaEvent(ctx: MetaContext | null, event: MetaEvent): Promise<void> {
  const cfg = config()
  if (!cfg || !ctx) return
  try {
    const userData: Record<string, unknown> = {}
    const email = event.email ? normalizeEmail(event.email) : null
    if (email) userData.em = [sha256(email)]
    const phone = event.phone ? normalizePhone(event.phone, event.country) : null
    if (phone) userData.ph = [sha256(phone)]
    if (ctx.ip) userData.client_ip_address = ctx.ip
    if (ctx.userAgent) userData.client_user_agent = ctx.userAgent
    if (ctx.fbp) userData.fbp = ctx.fbp
    if (ctx.fbc) userData.fbc = ctx.fbc

    const data: Record<string, unknown> = {
      event_name: event.name,
      event_time: Math.floor(Date.now() / 1000),
      event_id: event.eventId,
      action_source: 'website',
      user_data: userData,
    }
    if (ctx.sourceUrl) data.event_source_url = ctx.sourceUrl
    if (typeof event.value === 'number' && Number.isFinite(event.value)) {
      data.custom_data = { value: event.value, currency: (event.currency ?? 'EUR').toUpperCase() }
    }

    const body: Record<string, unknown> = { data: [data] }
    if (cfg.testCode) body.test_event_code = cfg.testCode

    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(cfg.pixelId)}/events?access_token=${encodeURIComponent(cfg.token)}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('[meta-capi] Envoi refusé', { event: event.name, status: res.status, detail: detail.slice(0, 300) })
    } else {
      // Réponse de Meta : { events_received, messages, fbtrace_id }. Rien de personnel.
      const reply = (await res.json().catch(() => null)) as { events_received?: unknown; fbtrace_id?: unknown } | null
      console.info('[meta-capi] Envoi accepté', {
        event: event.name,
        status: res.status,
        events_received: reply?.events_received ?? null,
        fbtrace_id: reply?.fbtrace_id ?? null,
        testCode: !!cfg.testCode,
      })
    }
  } catch (error) {
    console.error('[meta-capi] Envoi échoué', {
      event: event.name,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}

/** Contexte Meta transmis au webhook Stripe par les metadata de la session Checkout. */
export const META_METADATA_KEYS = {
  eventId: 'metaEventId',
  ip: 'metaIp',
  userAgent: 'metaUa',
  fbp: 'metaFbp',
  fbc: 'metaFbc',
  sourceUrl: 'metaUrl',
} as const

/** metadata Stripe (500 caractères au plus par valeur) à partir du contexte. */
export function metaContextToMetadata(ctx: MetaContext, eventId: string): Record<string, string> {
  const out: Record<string, string> = { [META_METADATA_KEYS.eventId]: eventId }
  const put = (key: string, value?: string) => {
    if (value) out[key] = value.slice(0, 500)
  }
  put(META_METADATA_KEYS.ip, ctx.ip)
  put(META_METADATA_KEYS.userAgent, ctx.userAgent)
  put(META_METADATA_KEYS.fbp, ctx.fbp)
  put(META_METADATA_KEYS.fbc, ctx.fbc)
  put(META_METADATA_KEYS.sourceUrl, ctx.sourceUrl)
  return out
}

/** Contexte relu dans les metadata de la session (webhook), ou null sans accord au checkout. */
export function metaContextFromMetadata(
  metadata: Record<string, string> | null | undefined
): { ctx: MetaContext; eventId: string } | null {
  const eventId = metadata?.[META_METADATA_KEYS.eventId]
  if (!metadata || !isEventId(eventId)) return null
  return {
    eventId,
    ctx: {
      ip: metadata[META_METADATA_KEYS.ip] || undefined,
      userAgent: metadata[META_METADATA_KEYS.userAgent] || undefined,
      fbp: metadata[META_METADATA_KEYS.fbp] || undefined,
      fbc: metadata[META_METADATA_KEYS.fbc] || undefined,
      sourceUrl: metadata[META_METADATA_KEYS.sourceUrl] || undefined,
    },
  }
}

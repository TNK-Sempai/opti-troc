/**
 * Consentement cookies (bloc 15) : constantes partagées entre le navigateur
 * (bandeau, lib/analytics.ts) et le serveur (lib/meta-capi.ts).
 */

/**
 * Cookie nécessaire qui transmet au serveur l'accord « Publicité ».
 * Valeur '1' quand la catégorie est acceptée, absent sinon. Sans lui, la
 * Conversions API de Meta n'envoie rien.
 */
export const ADS_CONSENT_COOKIE = 'ot_ads'

/**
 * Durée de validité d'un choix du bandeau, en secondes (6 mois). Passé ce
 * délai, le choix est ignoré et le bandeau revient.
 */
export const CONSENT_LIFETIME = 60 * 60 * 24 * 182

/** Durée de vie maximale du cookie ot_ads : jamais plus longue que le choix qui l'a posé. */
export const ADS_CONSENT_MAX_AGE = CONSENT_LIFETIME

/** Identifiant d'événement (dédoublonnage navigateur et serveur) : un uuid. */
export const EVENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isEventId(value: unknown): value is string {
  return typeof value === 'string' && EVENT_ID_PATTERN.test(value)
}

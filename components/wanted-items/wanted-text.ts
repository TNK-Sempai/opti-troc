/**
 * Textes calculés d'une recherche de confrère (date relative, calibre), dans
 * la langue de la page. Reçoivent la fonction de traduction de l'espace de
 * noms « wanted » (useTranslations('wanted') ou getTranslations('wanted')).
 */
import { formatDate } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

type Translate = (key: string, values?: Record<string, string | number>) => string

const P = 'wantedPublicCopy.'

/** « il y a 2 h », « hier », « il y a 3 j », sinon la date. */
export function relativeDayIn(t: Translate, value: string | null, locale: AppLocale, now = Date.now()): string {
  if (!value) return ''
  const diff = now - new Date(value).getTime()
  const hours = Math.floor(diff / 3_600_000)
  if (hours < 1) return t(P + 'relative.now')
  if (hours < 24) return t(P + 'relative.hours', { hours })
  const days = Math.floor(hours / 24)
  if (days === 1) return t(P + 'relative.yesterday')
  if (days < 30) return t(P + 'relative.days', { days })
  return formatDate(value, { day: 'numeric', month: 'short' }, locale)
}

/** « 52 □ 18 · 140 », « calibre 52 », ou null. */
export function wantedCalibreIn(
  t: Translate,
  lens?: number | null,
  bridge?: number | null,
  temple?: number | null
): string | null {
  if (!lens && !bridge && !temple) return null
  if (lens && bridge)
    return temple ? t(P + 'calibre.lensBridgeTemple', { lens, bridge, temple }) : t(P + 'calibre.lensBridge', { lens, bridge })
  if (lens) return temple ? t(P + 'calibre.lensTemple', { lens, temple }) : t(P + 'calibre.lens', { lens })
  return [bridge ? t(P + 'calibre.bridge', { bridge }) : null, temple ? t(P + 'calibre.temple', { temple }) : null]
    .filter(Boolean)
    .join(' · ')
}

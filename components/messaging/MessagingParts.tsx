/**
 * Petits éléments de la messagerie : icônes, avatar, nom et lieu de
 * l'interlocuteur, vignette de l'annonce, dates des messages.
 */
import Image from 'next/image'
import { FrameDrawing } from '@/components/brand/FrameDrawing'
import { initialsOf } from '@/components/espace/EspaceParts'
import { messagerieCopy as c } from '@/lib/copy/messagerie'
import shop from '@/components/shop/shop.module.css'
import m from './messaging.module.css'
import type { ConversationData, ConversationMember } from './types'
import { formatDate, formatTime } from '@/lib/format'
import type { AppLocale } from '@/lib/i18n/locales'

const PATHS = {
  search: 'M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm2 9-3.5-3.5',
  chevronLeft: 'm15 6-6 6 6 6',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z',
  shieldCheck: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM8.5 12l2.5 2.5 4.5-5',
  send: 'M4 12 20 4l-6 16-3-7z',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  close: 'M6 6l12 12M18 6 6 18',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
  check: 'm5 12 5 5 9-10',
} as const

export type MIconName = keyof typeof PATHS | 'more' | 'glasses'

export function MIcon({ name, small = false }: { name: MIconName; small?: boolean }) {
  const className = `${shop.icon} ${small ? shop.iconS : ''}`
  if (name === 'more') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="5" r="1.2" />
        <circle cx="12" cy="12" r="1.2" />
        <circle cx="12" cy="19" r="1.2" />
      </svg>
    )
  }
  if (name === 'glasses') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="6.5" cy="13" r="4" />
        <circle cx="17.5" cy="13" r="4" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

/** Nom affiché : la société, sinon le nom de la personne. */
export function memberName(member: ConversationMember | null): string {
  if (!member) return c.list.unknownMember
  const person = [member.first_name, member.last_name].filter(Boolean).join(' ')
  return member.company_name || person || c.list.unknownMember
}

/** "Lille, FR" comme dans la maquette. */
export function memberPlace(member: ConversationMember | null): string | null {
  if (!member) return null
  return [member.city, member.country].filter(Boolean).join(', ') || null
}

const AVATAR_TINTS = ['', m.avatarC1, m.avatarC2, m.avatarC3]

/** Initiales de la société, sur une teinte stable propre à chaque membre. */
export function Avatar({ member, size = 'm' }: { member: ConversationMember | null; size?: 's' | 'm' | 'l' }) {
  const key = member?.id ?? ''
  let hash = 0
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
  const tint = AVATAR_TINTS[hash % AVATAR_TINTS.length]
  const sizeClass = size === 's' ? m.avatarS : size === 'l' ? m.avatarL : ''
  return (
    <span className={`${m.avatar} ${tint} ${sizeClass}`} aria-hidden="true">
      {initialsOf(memberName(member)) || '?'}
    </span>
  )
}

/** Annonce ou recherche concernée, en une ligne. */
export function aboutLabel(conv: ConversationData): string | null {
  if (conv.listing) return conv.listing.title
  if (conv.wantedTitle) return c.list.wantedAbout(conv.wantedTitle)
  return null
}

/** Photo réelle de l'annonce, sinon le dessin ; loupe pour une recherche. */
export function AboutThumb({ photoUrl, wanted = false }: { photoUrl: string | null; wanted?: boolean }) {
  return (
    <span className={m.aboutThumb}>
      {wanted ? (
        <span className={m.aboutIcon}>
          <MIcon name="search" />
        </span>
      ) : photoUrl ? (
        <Image src={photoUrl} alt="" fill sizes="64px" />
      ) : (
        <FrameDrawing />
      )}
    </span>
  )
}

/** Clé de jour (comparaison seulement, jamais affichée). */
const dayKey = (d: Date) => formatDate(d)

/** Séparateur de date : Aujourd'hui, Hier, puis "lundi 24 novembre 2026". */
export function dateSeparator(value: string, locale?: AppLocale, now = new Date()): string {
  const d = new Date(value)
  if (dayKey(d) === dayKey(now)) return c.thread.today
  if (dayKey(d) === dayKey(new Date(now.getTime() - 86_400_000))) return c.thread.yesterday
  const label = formatDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, locale)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/** Clé de jour d'un message (comparaison seulement, jamais affichée). */
export function dayOf(value: string): string {
  return dayKey(new Date(value))
}

/** Heure d'un message : "10:42". */
export function messageTime(value: string, locale?: AppLocale): string {
  return formatTime(value, { hour: '2-digit', minute: '2-digit' }, locale)
}

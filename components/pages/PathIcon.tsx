import s from '@/components/shop/shop.module.css'

/** Icône à trait fin à partir d'un chemin SVG 24 x 24. Décorative sauf si `label` est fourni. */
export function PathIcon({ d, small = false, label }: { d: string; small?: boolean; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${s.icon} ${small ? s.iconS : ''}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={d} />
    </svg>
  )
}

export const ICONS = {
  check: 'm5 12 5 5 9-10',
  minus: 'M7 12h10',
  mail: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm0 0 9 6 9-6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  chevronDown: 'm6 9 6 6 6-6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
} as const

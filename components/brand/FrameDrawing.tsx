/**
 * Dessin vectoriel d'une monture, vue de face (repris de la maquette, Frame.dc.html).
 * Purement décoratif ou illustratif : aucun état, utilisable côté serveur.
 */

export type FrameShape = 'rect' | 'round' | 'pantos' | 'cat' | 'aviator' | 'club'

/** Teintes des montures dessinées : couleurs d'illustration, définies une seule fois. */
export const FRAME_COLORS = {
  gold: '#b8964f',
  black: '#1d1d1b',
  steel: '#8f8a7c',
  burgundy: '#8a3b4a',
  tortoise: '#3b2418',
} as const

const HINGE_DOT = '#8f8a7c'
const CLUB_RIM = '#a39a86'
const SHADOW = '#1a1a1a'

function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  return `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`
}

const SHAPES: Record<FrameShape, [string, number]> = {
  rect: [roundedRect(70, 84, 120, 76, 14), 11],
  round: ['M74 122a58 58 0 1 0 116 0a58 58 0 1 0 -116 0Z', 6],
  pantos: [roundedRect(72, 74, 120, 98, 44), 11],
  cat: ['M60 80 Q100 70 182 82 Q196 86 192 106 Q188 150 148 160 Q98 168 80 144 Q66 124 60 80 Z', 11],
  aviator: ['M70 88 Q70 76 90 76 L178 78 Q194 80 192 96 Q188 142 156 162 Q122 180 94 160 Q68 140 70 88 Z', 3.5],
  club: [roundedRect(72, 86, 118, 78, 32), 3],
}

interface FrameDrawingProps {
  shape?: FrameShape
  color?: string
  /** Verres solaires (teintés) ou clairs. */
  solar?: boolean
  /** Texte alternatif. Sans texte, le dessin est décoratif (aria-hidden). */
  label?: string
  className?: string
}

export function FrameDrawing({
  shape = 'pantos',
  color = FRAME_COLORS.gold,
  solar = false,
  label,
  className,
}: FrameDrawingProps) {
  const [lensPath, thick] = SHAPES[shape]
  const thin = thick < 7
  const rim = shape === 'club' ? CLUB_RIM : color
  const briW = thin ? 3.5 : 9
  const hingeW = thin ? 3.5 : 9
  const bridgeY = thin ? 96 : 92
  const sheen = Math.max(1, thick * 0.28)
  const lensFill = solar ? 'rgba(38,52,46,0.82)' : 'rgba(255,255,255,0.5)'
  const highlight = solar ? 0.3 : 0.75

  const half = (withHighlight: boolean) => (
    <>
      <path d={lensPath} fill={lensFill} stroke={rim} strokeWidth={thick} />
      <path d={lensPath} fill="none" stroke="#fff" strokeWidth={sheen} opacity={0.22} transform="translate(0 -1.5)" />
      <path d="M66 98 L40 93" stroke={color} strokeWidth={hingeW} />
      {shape === 'club' && (
        <path d="M62 102 Q62 76 98 76 L182 78 Q198 80 196 100" stroke={color} strokeWidth={15} />
      )}
      {withHighlight && <path d="M98 106 Q112 93 136 92" stroke="#fff" strokeWidth={4} opacity={highlight} />}
    </>
  )

  return (
    <svg
      viewBox="20 50 360 180"
      preserveAspectRatio="xMidYMid meet"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      overflow="visible"
    >
      <ellipse cx="200" cy="214" rx="150" ry="7" fill={SHADOW} opacity={0.09} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M186 104 Q200 ${bridgeY} 214 104`} stroke={color} strokeWidth={briW} />
        {shape === 'aviator' && <path d="M178 80 L222 80" stroke={color} strokeWidth={4} />}
        <g>{half(true)}</g>
        <g transform="translate(400 0) scale(-1 1)">{half(false)}</g>
        <circle cx="40" cy="93" r="3" fill={HINGE_DOT} />
        <circle cx="360" cy="93" r="3" fill={HINGE_DOT} />
      </g>
    </svg>
  )
}

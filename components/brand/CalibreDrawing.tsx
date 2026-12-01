/**
 * Dessin coté d'un calibre (verre, pont, branche), repris de la maquette
 * (Calibre.dc.html). Les couleurs passent par des variables CSS pour suivre
 * le fond sur lequel il est posé.
 */

interface CalibreDrawingProps {
  lens: number
  bridge: number
  temple: number
  /** Couleur de la monture (par défaut l'or du thème). */
  color?: string
  /** Couleur des cotes et des chiffres. */
  ink?: string
  /** Couleur des légendes VERRE, PONT, BRANCHE. */
  muted?: string
  className?: string
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)))

export function CalibreDrawing({
  lens: lensIn,
  bridge: bridgeIn,
  temple: templeIn,
  color = 'var(--color-gold)',
  ink = 'var(--color-dust-grey)',
  muted = 'currentColor',
  className,
}: CalibreDrawingProps) {
  const lens = clamp(lensIn, 38, 62)
  const bridge = clamp(bridgeIn, 12, 26)
  const temple = clamp(templeIn, 115, 155)

  const k = 3.1
  const lw = Math.round(lens * k)
  const bw = Math.round(bridge * k)
  const lh = Math.round(lw * 0.68)
  const total = lw * 2 + bw
  const x0 = Math.round((560 - total) / 2)
  const lensTop = 78
  const dimY = 46
  const tl = Math.round(temple * 2.8)
  const tx1 = Math.round((560 - tl) / 2)
  const tx2 = tx1 + tl

  const lx1 = x0
  const lx2 = x0 + lw
  const bx2 = x0 + lw + bw
  const rx1 = bx2
  const rx2 = x0 + total
  const tickA = dimY - 7
  const tickB = dimY + 7
  const guideA = dimY + 8
  const labY = dimY - 12
  const capY = dimY - 28
  const lMid = x0 + Math.round(lw / 2)
  const bMid = x0 + lw + Math.round(bw / 2)
  const tMid = tx1 + Math.round(tl / 2)
  const r = Math.round(lh * 0.42)
  const briY = lensTop + 22
  const briC = lensTop + 6
  const hingeY = lensTop + 18
  const tBend = tx1 + Math.round(tl * 0.8)
  const tCurve = tx1 + Math.round(tl * 0.93)

  return (
    <svg
      viewBox="0 0 560 300"
      className={className}
      role="img"
      aria-label={`Calibre ${lens} carré ${bridge}, branche ${temple} mm`}
      style={{ fontFamily: 'var(--font-mono)' }}
    >
      <g style={{ stroke: ink }} strokeWidth={1.2} fill="none">
        <path d={`M${lx1} ${dimY} H${lx2} M${lx1} ${tickA} V${tickB} M${lx2} ${tickA} V${tickB}`} />
        <path d={`M${lx2} ${dimY} H${bx2} M${bx2} ${tickA} V${tickB}`} />
        <path
          d={`M${lx1} ${guideA} V${lensTop} M${lx2} ${guideA} V${lensTop} M${bx2} ${guideA} V${lensTop}`}
          strokeDasharray="3 4"
          opacity={0.5}
        />
        <path d={`M${tx1} 262 H${tx2} M${tx1} 254 V270 M${tx2} 254 V270`} />
      </g>
      <g fontSize={15} style={{ fill: ink }} textAnchor="middle" fontWeight={500}>
        <text x={lMid} y={labY}>{lens}</text>
        <text x={bMid} y={labY}>{bridge}</text>
        <text x={tMid} y={286}>{temple}</text>
      </g>
      <g fontSize={10} style={{ fill: muted }} textAnchor="middle" letterSpacing={1} aria-hidden="true">
        <text x={lMid} y={capY}>VERRE</text>
        <text x={bMid} y={capY}>PONT</text>
        <text x={tMid} y={250}>BRANCHE</text>
      </g>
      <g fill="none" style={{ stroke: color }} strokeLinecap="round" strokeLinejoin="round">
        <rect x={lx1} y={lensTop} width={lw} height={lh} rx={r} strokeWidth={7} fill="rgba(255,255,255,0.55)" />
        <rect x={rx1} y={lensTop} width={lw} height={lh} rx={r} strokeWidth={7} fill="rgba(255,255,255,0.55)" />
        <path d={`M${lx2} ${briY} Q${bMid} ${briC} ${bx2} ${briY}`} strokeWidth={6} />
        <path d={`M${lx1} ${hingeY} l-16 -3 M${rx2} ${hingeY} l16 -3`} strokeWidth={6} />
        <path d={`M${tx1} 228 L${tBend} 228 Q${tCurve} 230 ${tx2} 244`} strokeWidth={6} />
      </g>
    </svg>
  )
}

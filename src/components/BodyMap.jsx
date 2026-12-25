import { useId } from 'react'
import { SHAPES } from '../muscleShapes'
import frontImg from '../assets/body-front.webp'
import backImg from '../assets/body-back.webp'

const IMG = { front: frontImg, back: backImg }

const fillFor = (st) => {
  switch (st?.kind) {
    case 'primary': case 'done': return '#ff6a2b'
    case 'secondary': return 'rgba(255,106,43,.42)'
    case 'progress': return `rgba(255,106,43,${0.3 + 0.45 * (st.ratio || 0)})`
    default: return 'transparent'
  }
}
const glows = (st) => st?.kind === 'primary' || st?.kind === 'done'

/**
 * Ilustración anatómica (frente/espalda) con cada grupo muscular como forma vectorial encima.
 * states: { muscleId: { kind: 'primary'|'secondary'|'progress'|'done'|'none', ratio? } }
 */
export default function BodyMap({ view = 'front', states = {}, selected, onSelect, width = 170 }) {
  const gid = useId().replace(/:/g, '')
  const { w, h, muscles } = SHAPES[view]
  const interactive = !!onSelect

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={width} style={{ touchAction: 'manipulation', display: 'block' }} role="img"
      aria-label={view === 'front' ? 'Vista frontal' : 'Vista trasera'}>
      <defs>
        <filter id={`g${gid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <image style={{ mixBlendMode: 'lighten' }} href={IMG[view]} width={w} height={h} />
      {Object.entries(muscles).map(([id, d]) => {
        const st = states[id]
        const sel = selected === id
        return (
          <g key={id} filter={glows(st) ? `url(#g${gid})` : undefined}
            onClick={interactive ? (e) => { e.stopPropagation(); onSelect(sel ? null : id) } : undefined}
            style={{ cursor: interactive ? 'pointer' : 'default' }}>
            <path d={d} fill={fillFor(st)} stroke={sel ? '#f6f0e8' : 'none'} strokeWidth="3" strokeLinejoin="round" style={{ transition: 'fill .3s' }} />
          </g>
        )
      })}
    </svg>
  )
}

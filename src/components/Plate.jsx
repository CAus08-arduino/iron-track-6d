import { cn } from '../ui'

const Letters = ({ fill, text, id }) => (
  <g fill={fill} className="cast" fontSize="24" textAnchor="middle" style={{ letterSpacing: '.06em' }}>
    <text><textPath href={`#${id}-up`} startOffset="50%">IRONTRACK</textPath></text>
    <text><textPath href={`#${id}-dn`} startOffset="50%">{text}</textPath></text>
  </g>
)

/**
 * Disco de hierro fundido. `heat` (0-1) lo pone al rojo: es una segunda capa
 * que solo cambia de opacidad, para que vaya fluido en el móvil.
 */
export default function Plate({ text, heat = 0, className, children }) {
  const layer = (hot) => (
    <svg viewBox="0 0 300 300" aria-hidden="true" className="absolute inset-0 h-full w-full"
      style={hot ? { opacity: heat, transition: 'opacity .25s linear', willChange: 'opacity' } : undefined}>
      <defs>
        <radialGradient id="pl-iron" cx=".38" cy=".28" r=".85"><stop stopColor="#5a514b" /><stop offset=".45" stopColor="#2f2a27" /><stop offset="1" stopColor="#141110" /></radialGradient>
        <radialGradient id="pl-in" cx=".5" cy=".62" r=".7"><stop stopColor="#1f1b19" /><stop offset="1" stopColor="#0d0b0a" /></radialGradient>
        <radialGradient id="pl-hot"><stop offset=".6" stopColor="#7a1605" /><stop offset=".78" stopColor="#ff6a2b" /><stop offset=".92" stopColor="#ffb765" /><stop offset="1" stopColor="#ff6a2b" /></radialGradient>
        <path id={hot ? 'plh-up' : 'pl-up'} d="M38 150a112 112 0 0 1 224 0" /><path id={hot ? 'plh-dn' : 'pl-dn'} d="M26 150a124 124 0 0 0 248 0" />
      </defs>
      <circle cx="150" cy="150" r="144" fill="#0b0a09" />
      <circle cx="150" cy="150" r="142" fill={hot ? 'url(#pl-hot)' : 'url(#pl-iron)'} />
      <circle cx="150" cy="150" r="138" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="2" />
      <circle cx="150" cy="150" r="90" fill="url(#pl-in)" stroke="#000" strokeOpacity=".6" strokeWidth="5" />
      <circle cx="150" cy="151.5" r="93" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="1.5" />
      <g transform="translate(0 2)"><Letters fill="rgba(0,0,0,.7)" text={text} id={hot ? 'plh' : 'pl'} /></g>
      <Letters fill={hot ? '#fff3e2' : '#d3c9bd'} text={text} id={hot ? 'plh' : 'pl'} />
    </svg>
  )
  return (
    <div className={cn('relative aspect-square w-full', className)}>
      <div aria-hidden="true" className="pointer-events-none absolute -inset-[14%]" style={{ opacity: heat, transition: 'opacity .25s linear', background: 'radial-gradient(closest-side, #ff6a2bcc 72%, #ff6a2b00)' }} />
      {layer(false)}{layer(true)}
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  )
}

/** La barra del ejercicio: cada serie hecha carga un disco */
export function SetBar({ total, done, className }) {
  const n = Math.max(1, total), gap = Math.min(46, 262 / n), w = gap * 0.78
  return (
    <svg viewBox="0 0 390 72" role="img" aria-label={`${done} de ${total} series hechas`} className={cn('block w-full overflow-hidden', className)}>
      <defs>
        <linearGradient id="sb-steel" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#efe6da" /><stop offset=".45" stopColor="#978b80" /><stop offset="1" stopColor="#443c36" /></linearGradient>
        <linearGradient id="sb-disc" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#6e645c" /><stop offset=".18" stopColor="#3f3833" /><stop offset="1" stopColor="#181513" /></linearGradient>
      </defs>
      <rect y="32" width="96" height="8" fill="url(#sb-steel)" /><rect x="96" y="22" width="12" height="28" rx="2" fill="url(#sb-steel)" /><rect x="108" y="29" width="282" height="14" rx="3" fill="url(#sb-steel)" />
      {Array.from({ length: n }, (_, i) => {
        const x = 122 + i * gap
        return (
          <g key={i}>
            <rect x={x} y="3" width={w} height="66" rx="4" fill="none" stroke="#6b615a" strokeWidth="1.5" strokeDasharray="4 4" />
            <g className={cn('disc', i >= done && 'off')}>
              <rect x={x} y="3" width={w} height="66" rx="4" fill="url(#sb-disc)" stroke="#110f0e" />
              <rect x={x + w / 3} y="10" width={w / 3} height="52" rx="2" fill="#62c48f" />
            </g>
          </g>
        )
      })}
    </svg>
  )
}

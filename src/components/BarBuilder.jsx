import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, RotateCcw, Undo2, X } from 'lucide-react'
import { BAR_OPTIONS } from '../data'
import { fmtKg } from '../utils'
import { Button } from '../ui'

const PLATES = [1.25, 2.5, 5, 10, 15, 20]
const COL = { 1.25: '#a1a1aa', 2.5: '#f97316', 5: '#e4e4e7', 10: '#22c55e', 15: '#eab308', 20: '#3b82f6' }
const H = { 1.25: 44, 2.5: 56, 5: 72, 10: 94, 15: 114, 20: 136 }

function decompose(side) {
  const out = []
  let rem = side
  for (const p of [...PLATES].reverse()) while (rem + 1e-9 >= p) { out.push(p); rem -= p }
  return rem < 1e-6 ? out : []
}

export default function BarBuilder({ initialKg, settings, onBarChange, onApply, onClose }) {
  const [bar, setBar] = useState(settings.barKg)
  const [plates, setPlates] = useState(() => (initialKg > settings.barKg ? decompose((initialKg - settings.barKg) / 2) : []))
  const side = plates.reduce((a, b) => a + b, 0)
  const total = Math.round((side * 2 + bar) * 100) / 100
  const shown = [...plates].sort((a, b) => b - a)
  const w = Math.max(5, Math.min(16, 106 / Math.max(1, shown.length) - 2))

  const pickBar = (kg) => { setBar(kg); onBarChange(kg) }
  let x = 196
  const rects = shown.map((p, i) => { const r = { p, x, i }; x += w + 2; return r })

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xl font-black">Armar barra</h3>
        <button onClick={onClose} aria-label="Cerrar" className="grid h-11 w-11 place-items-center rounded-xl bg-card2"><X /></button>
      </div>

      <div className="mb-1 text-sm font-semibold text-zinc-300">Tu barra</div>
      <div className="mb-4 grid grid-cols-2 gap-2">
        {BAR_OPTIONS.map((o) => (
          <motion.button key={o.kg} whileTap={{ scale: 0.96 }} onClick={() => pickBar(o.kg)}
            className={`rounded-xl px-3 py-2.5 text-left ${bar === o.kg ? 'bg-zinc-100 text-black' : 'bg-card2 text-zinc-200'}`}>
            <div className="text-sm font-bold leading-tight">{o.label}</div>
            <div className="text-lg font-black">{o.sub}</div>
          </motion.button>
        ))}
      </div>

      <div className="rounded-2xl bg-bg p-2">
        <svg viewBox="0 0 320 170" className="w-full" role="img" aria-label="Barra con discos">
          <rect x="8" y="81" width="304" height="8" rx="4" fill={bar === 0 ? '#3f3f46' : '#a1a1aa'} />
          <rect x="130" y="74" width="60" height="22" rx="3" fill="#52525b" opacity={bar === 0 ? 0.4 : 1} />
          {[false, true].map((mirror) => (
            <g key={mirror} opacity={mirror ? 0.3 : 1}>
              <rect x={mirror ? 124 : 190} y="70" width="6" height="30" rx="2" fill="#71717a" />
              {rects.map(({ p, x: px, i }) => (
                <motion.rect key={p + '-' + i} initial={{ opacity: 0, scaleY: 0.2 }} animate={{ opacity: 1, scaleY: 1 }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }} transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  x={mirror ? 320 - px - w : px + 0} y={85 - H[p] / 2} width={w} height={H[p]} rx="3" fill={COL[p]} stroke="#09090b" strokeWidth="1" />
              ))}
            </g>
          ))}
        </svg>
        <div className="-mt-1 pb-1 text-center text-xs text-zinc-400">Los discos se ponen a un lado y se duplican en el otro</div>
      </div>

      <div className="mb-1 mt-4 text-sm font-semibold text-zinc-300">Toca los discos de un lado</div>
      <div className="grid grid-cols-3 gap-2">
        {PLATES.map((p) => (
          <motion.button key={p} whileTap={{ scale: 0.92 }} onClick={() => plates.length < 12 && setPlates([...plates, p])}
            className="flex h-16 items-center justify-center gap-2 rounded-xl bg-card2 text-lg font-black">
            <span className="h-5 w-3 rounded-sm" style={{ background: COL[p] }} />{p}<span className="text-xs font-bold text-zinc-400">kg</span>
          </motion.button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button variant="secondary" className="h-12" disabled={!plates.length} onClick={() => setPlates(plates.slice(0, -1))}><Undo2 size={18} /> Quitar último</Button>
        <Button variant="secondary" className="h-12" disabled={!plates.length} onClick={() => setPlates([])}><RotateCcw size={18} /> Limpiar</Button>
      </div>

      <div className="sticky -bottom-5 -mx-5 mt-4 flex items-center gap-4 border-t border-line bg-card px-5 pb-5 pt-3">
        <div aria-live="polite">
          <div className="text-4xl font-black leading-none tabular-nums">{fmtKg(total)} <span className="text-lg">kg</span></div>
          <div className="mt-1 text-xs tabular-nums text-zinc-400">{fmtKg(side)} por lado + barra {fmtKg(bar)}</div>
        </div>
        <Button className="h-16 flex-1 text-lg" onClick={() => onApply(total)}><Check /> Usar</Button>
      </div>
    </div>
  )
}

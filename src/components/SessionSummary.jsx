import { useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, Flame, HeartPulse, Trophy, Weight } from 'lucide-react'
import { Button, Sheet } from '../ui'
import { fmtDuration } from '../utils'

function Tile({ icon: Icon, label, value, unit, color }) {
  return (
    <div className="rounded-2xl border border-line bg-bg p-4">
      <Icon size={20} className={color} />
      <div className="mt-2 text-3xl font-black tabular-nums">{value}<span className="ml-1 text-sm font-bold text-zinc-400">{unit}</span></div>
      <div className="text-xs text-zinc-400">{label}</div>
    </div>
  )
}

export default function SessionSummary({ data, onClose }) {
  const [copied, setCopied] = useState(false)
  const d = data
  const text = d ? `IronTrack 6D · ${d.title}\nTiempo: ${fmtDuration(d.ms)}\nVolumen: ${d.volume} kg\nCalorías (est.): ${d.kcal} kcal\nSeries: ${d.sets}${d.prs.length ? `\nPRs: ${d.prs.join(', ')}` : ''}` : ''
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch { /* sin portapapeles */ }
  }
  return (
    <Sheet open={!!d} onClose={onClose}>
      {d && (
        <div>
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 12 }} className="text-center">
            <h2 className="mt-1 text-3xl font-black text-neon">¡Bestial!</h2>
            <p className="mt-1 text-sm text-zinc-400">{d.title} · {d.sets} series</p>
          </motion.div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <Tile icon={Clock} color="text-zinc-400" label="Tiempo total" value={fmtDuration(d.ms)} />
            {d.volume > 0 ? <Tile icon={Weight} color="text-zinc-400" label="Peso levantado" value={d.volume.toLocaleString('es-ES')} unit="kg" /> : <Tile icon={Weight} color="text-zinc-400" label="Series hechas" value={d.sets} />}
            <Tile icon={Flame} color="text-zinc-400" label="Calorías estimadas" value={d.kcal} unit="kcal" />
            <Tile icon={Trophy} color="text-yellow-400" label="Récords nuevos" value={d.prs.length} />
          </div>
          {d.prs.length > 0 && (
            <div className="mt-3 rounded-xl bg-yellow-400/10 p-3 text-sm text-yellow-300">
              {d.prs.map((n) => <div key={n} className="flex items-center gap-2"><Trophy size={14} /> {n}</div>)}
            </div>
          )}

          <a href="samsunghealth://" className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-neon font-bold text-black active:scale-[.98]">
            <HeartPulse /> Abrir Samsung Health
          </a>
          <Button variant="secondary" className="mt-2 w-full" onClick={copy}>{copied ? '¡Copiado! Pégalo en Samsung Health' : 'Copiar resumen'}</Button>
          <p className="mt-2 text-center text-xs text-zinc-400">Samsung Health no permite recibir datos de otras apps: copia el resumen y regístralo allí. Las calorías son una estimación (≈5 MET).</p>
          <Button variant="outline" className="mt-3 w-full" onClick={onClose}>Cerrar</Button>
        </div>
      )}
    </Sheet>
  )
}

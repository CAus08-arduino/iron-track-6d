import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, CircleHelp, Dumbbell, Flame, Pencil, Plus, TrendingUp, X } from 'lucide-react'
import { TECHNIQUES } from '../data'
import { Badge, Card, cn } from '../ui'
import { fmtKg, formatPrev, num, parseTarget, shouldProgress } from '../utils'

const inp = 'h-14 w-full rounded-xl border border-line bg-bg text-center text-2xl font-black outline-none focus:border-neon placeholder:text-zinc-600 placeholder:font-semibold'
const isWarm = (s) => s.tech === 'Calentamiento'

export default function ExerciseCard({ ex, index, sets, prev, editing, onChange, onToggle, onBar, onEdit, onGuide, onAdd, onRemove, onApplyKg }) {
  const [open, setOpen] = useState(true)
  const t = parseTarget(ex.reps)
  const prevText = prev ? formatPrev(prev, t.mode) : null
  const progress = shouldProgress(ex, prev)
  const suggested = progress ? Math.max(...prev.map((s) => num(s.kg))) + 2.5 : 0
  const workDone = sets.filter((s) => s.done && !isWarm(s)).length
  const repLabel = t.mode === 'time' ? 'Seg' : 'Reps'
  const complete = workDone >= ex.sets
  let wi = -1

  return (
    <Card className={cn('p-4 transition-colors', complete && 'border-neon/50')}>
      <div className="flex items-start gap-3">
        <button onClick={() => setOpen((o) => !o)} className="flex min-w-0 flex-1 items-start gap-3 text-left" aria-expanded={open}>
          <div className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-black', complete ? 'bg-neon text-black' : 'bg-card2 text-neon')}>
            {complete ? <Check size={18} strokeWidth={4} /> : index + 1}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[17px] font-bold leading-snug">{ex.name}</h3>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <Badge className="bg-fire/15 text-fire">{ex.bench}</Badge>
              <Badge className="bg-neon/15 text-neon">{ex.sets} × {ex.reps}</Badge>
              <Badge className="bg-card2 text-zinc-300">⏱ {ex.rest}s</Badge>
              {!open && <Badge className="bg-card2 text-zinc-300">{Math.min(workDone, ex.sets)}/{ex.sets} series</Badge>}
            </div>
          </div>
        </button>
        <div className="flex gap-2">
          <button onClick={onGuide} aria-label="Cómo hacerlo" className="grid h-11 w-11 place-items-center rounded-xl bg-neon/15 text-neon active:scale-95"><CircleHelp size={22} /></button>
          {editing && <button onClick={onEdit} aria-label="Editar" className="grid h-11 w-11 place-items-center rounded-xl bg-fire text-black active:scale-95"><Pencil size={20} /></button>}
          <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Contraer' : 'Expandir'} className="grid h-11 w-11 place-items-center rounded-xl bg-card2">
            <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={20} /></motion.span>
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="text-sm text-zinc-400">
                {prevText ? <>Anterior: <span className="font-semibold text-zinc-200">{prevText}</span></> : 'Sin registro anterior'}
              </div>
              <motion.button whileTap={{ scale: 0.94 }} onClick={onGuide} className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-neon/15 px-3 text-sm font-bold text-neon">
                <CircleHelp size={16} /> Cómo hacerlo
              </motion.button>
            </div>
            {progress && (
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }}
                className="mt-2 rounded-xl border border-neon/40 bg-neon/15 px-3 py-2">
                <div className="flex items-center gap-2 text-sm font-bold text-neon"><TrendingUp size={18} /> ¡Sube peso hoy! (+1.25 o +2.5 kg)</div>
                <button onClick={() => onApplyKg(suggested)} className="mt-2 h-10 w-full rounded-lg bg-neon text-sm font-black text-black active:scale-[.98]">
                  Usar {fmtKg(suggested)} kg en las series pendientes
                </button>
              </motion.div>
            )}

            <div className="mt-3 space-y-3">
              {sets.map((s, i) => {
                const warm = isWarm(s)
                if (!warm) wi++
                const ph = warm ? null : prev?.[wi] || prev?.[prev.length - 1]
                const extra = !warm && wi >= ex.sets
                return (
                  <div key={i} className={cn('rounded-xl p-2 transition-colors', s.done ? 'bg-neon/10' : 'bg-card2/50', warm && 'ring-1 ring-yellow-400/30')}>
                    <div className="flex items-end gap-2">
                      <div className={cn('w-6 pb-4 text-center text-sm font-black', warm ? 'text-yellow-400' : 'text-zinc-500')}>{warm ? <Flame size={15} className="mx-auto" /> : wi + 1}</div>
                      <label className="flex-1">
                        <span className="block text-center text-[10px] uppercase tracking-wider text-zinc-500">Peso (kg)</span>
                        <input type="number" inputMode="decimal" step="0.25" value={s.kg} placeholder={ph ? String(ph.kg || '') : '0'}
                          onChange={(e) => onChange(i, { kg: e.target.value })} className={inp} />
                      </label>
                      <label className="flex-1">
                        <span className="block text-center text-[10px] uppercase tracking-wider text-zinc-500">{repLabel}</span>
                        <input type="number" inputMode="numeric" value={s.reps} placeholder={ph ? String(ph.reps || '') : t.max ? String(t.max) : '0'}
                          onChange={(e) => onChange(i, { reps: e.target.value })} className={inp} />
                      </label>
                      <motion.button whileTap={{ scale: 0.85 }} onClick={() => onToggle(i)} aria-label={`Serie ${i + 1} completada`} aria-pressed={s.done}
                        className={cn('grid h-14 w-16 shrink-0 place-items-center rounded-xl border-2 transition-colors', s.done ? 'border-neon bg-neon text-black' : 'border-zinc-600 text-zinc-600')}>
                        <Check size={30} strokeWidth={4} />
                      </motion.button>
                    </div>
                    <div className="mt-2 flex gap-2 pl-8">
                      <motion.button whileTap={{ scale: 0.95 }} onClick={() => onBar(i)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-fire/15 px-2 text-sm font-bold text-fire">
                        <Dumbbell size={16} /> Armar barra
                      </motion.button>
                      <select value={s.tech} onChange={(e) => onChange(i, { tech: e.target.value })} aria-label="Técnica"
                        className={cn('h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 text-sm', warm ? 'text-yellow-400' : s.tech !== 'Normal' ? 'text-fire' : 'text-zinc-400')}>
                        {TECHNIQUES.map((x) => <option key={x}>{x}</option>)}
                      </select>
                      {(warm || extra) && (
                        <button onClick={() => onRemove(i)} aria-label="Quitar serie" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-950 text-red-400"><X size={18} /></button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => onAdd('warm')} className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-dashed border-yellow-400/50 text-sm font-bold text-yellow-400 active:scale-95"><Flame size={16} /> Calentamiento</button>
              <button onClick={() => onAdd('extra')} className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-sm font-bold text-zinc-400 active:scale-95"><Plus size={16} /> Serie extra</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

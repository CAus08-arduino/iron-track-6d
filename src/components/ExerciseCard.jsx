import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, CircleHelp, Copy, Dumbbell, Flame, Minus, Pencil, Play, Plus, Square, TrendingUp, Trophy, X } from 'lucide-react'
import { TECHNIQUES } from '../data'
import { Badge, Card, cn } from '../ui'
import { fmtKg, formatPrev, num, parseTarget, shouldProgress } from '../utils'

const isWarm = (s) => s.tech === 'Calentamiento'

function Stopwatch({ t0 }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i) }, [])
  const s = Math.max(0, Math.floor((now - t0) / 1000))
  return <span className="tabular-nums">{String(Math.floor(s / 60)).padStart(2, '0')}:{String(s % 60).padStart(2, '0')}</span>
}

function Countdown({ t0, total }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(i) }, [])
  const left = Math.max(0, Math.ceil(total - (now - t0) / 1000))
  return <span className="tabular-nums">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</span>
}

/** Entrada numérica con botones − / + grandes (no hace falta abrir el teclado) */
function Stepper({ label, value, placeholder, step, inputMode, onChange }) {
  const bump = (d) => {
    const cur = value !== '' ? Number(value) : Number(placeholder) || 0
    const next = Math.max(0, Math.round((cur + d) * 100) / 100)
    onChange(String(next))
    try { navigator.vibrate?.(8) } catch { /* sin vibración */ }
  }
  const btn = 'grid h-14 w-11 shrink-0 place-items-center rounded-xl bg-card2 text-zinc-100 active:scale-90 active:bg-neon active:text-black'
  return (
    <div>
      <span className="block text-center text-[10px] uppercase tracking-wider text-zinc-500">{label}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Restar ${label}`} onClick={() => bump(-step)} className={btn}><Minus size={22} strokeWidth={3} /></button>
        <input type="number" inputMode={inputMode} step="0.25" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
          className="h-14 w-full min-w-0 rounded-xl border border-line bg-bg text-center text-2xl font-black outline-none focus:border-neon placeholder:text-zinc-600 placeholder:font-semibold" />
        <button type="button" aria-label={`Sumar ${label}`} onClick={() => bump(step)} className={btn}><Plus size={22} strokeWidth={3} /></button>
      </div>
    </div>
  )
}

export default function ExerciseCard({ ex, index, sets, prev, editing, onChange, onToggle, onBar, onEdit, onGuide, onAdd, onRemove, onApplyKg, onCopy, live, onStart, onFinish, onCancel }) {
  const [open, setOpen] = useState(true)
  const t = parseTarget(ex.reps)
  const prevText = prev ? formatPrev(prev, t.mode) : null
  const progress = shouldProgress(ex, prev)
  const suggested = progress ? Math.max(...prev.map((s) => num(s.kg))) + 2.5 : 0
  const workDone = sets.filter((s) => s.done && !isWarm(s)).length
  const repLabel = t.mode === 'time' ? 'Segundos' : t.mode === 'cycle' ? 'Ciclos' : 'Reps'
  const timed = t.mode === 'time', cycle = t.mode === 'cycle'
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
                const L = live && live.i === i ? live : null
                return (
                  <motion.div key={i}
                    animate={L?.phase === 'run' ? { boxShadow: ['0 0 0 2px #f97316, 0 0 0px #f9731600', '0 0 0 2px #f97316, 0 0 22px #f97316aa', '0 0 0 2px #f97316, 0 0 0px #f9731600'] } : { boxShadow: '0 0 0 0px #f9731600' }}
                    transition={L?.phase === 'run' ? { duration: 1.4, repeat: Infinity } : { duration: 0.2 }}
                    className={cn('rounded-xl p-2 transition-colors', L ? 'bg-fire/10' : s.done ? 'bg-neon/10' : 'bg-card2/50', warm && !L && 'ring-1 ring-yellow-400/30')}>
                    <div className="mb-1.5 flex items-center gap-2 pl-1">
                      <span className={cn('text-sm font-black', warm ? 'text-yellow-400' : 'text-zinc-400')}>
                        {warm ? <span className="flex items-center gap-1"><Flame size={14} /> Calentamiento</span> : `Serie ${wi + 1}`}
                      </span>
                      {s.done && s.pr && (
                        <motion.span initial={{ scale: 0.3, rotate: -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}
                          className="flex items-center gap-1 rounded-md bg-yellow-400 px-2 py-0.5 text-xs font-black text-black shadow shadow-yellow-400/40">
                          <Trophy size={13} /> NUEVO PR
                        </motion.span>
                      )}
                    </div>
                    {timed ? (
                      <Stepper label="Segundos (objetivo)" value={s.reps !== '' ? s.reps : String(t.max)} placeholder={String(t.max)} step={5} inputMode="numeric"
                        onChange={(v) => onChange(i, { reps: v })} />
                    ) : cycle ? (
                      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                        <Stepper label="Peso (kg)" value={s.kg} placeholder={ph ? String(ph.kg || '') : '0'} step={2.5} inputMode="decimal"
                          onChange={(v) => onChange(i, { kg: v })} />
                        <div className="grid h-14 place-items-center rounded-xl bg-neon/10 px-3 text-center text-sm font-black leading-tight text-neon">{t.max} {t.max === 1 ? 'ciclo' : 'ciclos'}<span className="text-[10px] font-bold text-zinc-400">fijo</span></div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <Stepper label="Peso (kg)" value={s.kg} placeholder={ph ? String(ph.kg || '') : '0'} step={2.5} inputMode="decimal"
                          onChange={(v) => onChange(i, { kg: v })} />
                        <Stepper label={repLabel} value={s.reps} placeholder={ph ? String(ph.reps || '') : t.max ? String(t.max) : '0'} step={1} inputMode="numeric"
                          onChange={(v) => onChange(i, { reps: v })} />
                      </div>
                    )}
                    {L?.phase === 'count' ? (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex h-20 flex-1 items-center justify-center rounded-xl border-2 border-fire bg-fire/15">
                          <AnimatePresence mode="popLayout">
                            <motion.span key={L.n} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
                              className="text-6xl font-black text-fire">{L.n}</motion.span>
                          </AnimatePresence>
                        </div>
                        <button onClick={onCancel} className="h-20 w-24 rounded-xl bg-card2 text-sm font-bold text-zinc-300 active:scale-95">Cancelar</button>
                      </div>
                    ) : L?.phase === 'run' ? (
                      <div className="mt-2">
                        <div className="mb-2 flex items-center justify-center gap-2 rounded-xl bg-bg py-2 text-fire">
                          <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }} className="h-3 w-3 rounded-full bg-fire" />
                          <span className="text-xs font-bold uppercase tracking-wider">{L.target ? 'Aguanta' : 'Bajo tensión'}</span>
                          <span className="text-4xl font-black">{L.target ? <Countdown t0={L.t0} total={L.target} /> : <Stopwatch t0={L.t0} />}</span>
                        </div>
                        <motion.button whileTap={{ scale: 0.97 }} onClick={onFinish} aria-label="Terminar serie"
                          className="flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-fire text-xl font-black tracking-wide text-black">
                          <Square size={22} fill="currentColor" /> TERMINAR SERIE
                        </motion.button>
                      </div>
                    ) : s.done ? (
                      <div className="mt-2 flex gap-2">
                        <motion.button whileTap={{ scale: 0.95 }} onClick={() => onToggle(i)} aria-label={`Serie ${i + 1} completada`} aria-pressed
                          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-neon bg-neon text-base font-black text-black">
                          <Check size={26} strokeWidth={4} /> Hecha{s.tut ? ` · ${s.tut}s` : ''} <span className="text-[10px] font-bold opacity-60">(toca: deshacer)</span>
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.92 }} onClick={() => onCopy(i)} aria-label="Copiar serie anterior"
                          className="flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-card2 text-[10px] font-bold uppercase text-zinc-300">
                          <Copy size={20} />Copiar
                        </motion.button>
                      </div>
                    ) : (
                      <div className="mt-2">
                        <div className="flex gap-2">
                          <motion.button whileTap={{ scale: 0.97 }} onClick={() => onStart(i)} aria-label={`Iniciar serie ${i + 1}`}
                            className="flex h-16 flex-1 items-center justify-center gap-2 rounded-xl bg-neon text-xl font-black tracking-wide text-black shadow-lg shadow-neon/25">
                            <Play size={24} fill="currentColor" /> INICIAR SERIE
                          </motion.button>
                          <motion.button whileTap={{ scale: 0.92 }} onClick={() => onCopy(i)} aria-label="Copiar serie anterior"
                            className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-card2 text-[10px] font-bold uppercase text-zinc-300">
                            <Copy size={20} />Copiar
                          </motion.button>
                        </div>
                        <button onClick={() => onToggle(i)} aria-label={`Marcar serie ${i + 1} hecha`} className="mt-1.5 h-8 w-full rounded-lg text-xs font-semibold text-zinc-500 active:text-zinc-300">
                          Marcar como hecha sin cronómetro
                        </button>
                      </div>
                    )}
                    <div className="mt-2 flex gap-2">
                      {!timed && <motion.button whileTap={{ scale: 0.95 }} onClick={() => onBar(i)}
                        className="flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-fire/15 px-2 text-sm font-bold text-fire">
                        <Dumbbell size={16} /> Armar barra
                      </motion.button>}
                      <select value={s.tech} onChange={(e) => onChange(i, { tech: e.target.value })} aria-label="Técnica"
                        className={cn('h-10 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 text-sm', warm ? 'text-yellow-400' : s.tech !== 'Normal' ? 'text-fire' : 'text-zinc-400')}>
                        {TECHNIQUES.map((x) => <option key={x}>{x}</option>)}
                      </select>
                      {(warm || extra) && (
                        <button onClick={() => onRemove(i)} aria-label="Quitar serie" className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-red-950 text-red-400"><X size={18} /></button>
                      )}
                    </div>
                  </motion.div>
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

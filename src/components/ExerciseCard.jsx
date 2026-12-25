import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, ChevronRight, CircleHelp, Copy, Dumbbell, Flame, Minus, Pencil, Play, Plus, Square, TrendingUp, Trophy, Undo2, X } from 'lucide-react'
import { TECHNIQUES } from '../data'
import { Badge, Card, cn } from '../ui'
import { fmtKg, fmtMark, formatPrev, needsWeight, num, parseTarget, setDefaults, shouldProgress } from '../utils'

const isWarm = (s) => s.tech === 'Calentamiento'
// Referencia fija: solo se desplaza al aparecer, no en cada cambio
const showAlert = (el) => el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/** Cronómetro de la serie; con `total` cuenta hacia atrás */
function Clock({ t0, total }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(i) }, [])
  const s = (now - t0) / 1000
  return <span className="tabular-nums">{mmss(Math.max(0, total ? Math.ceil(total - s) : Math.floor(s)))}</span>
}

const bump = (value, fallback, d) => {
  try { navigator.vibrate?.(8) } catch { /* sin vibración */ }
  return String(Math.max(0, Math.round((num(value !== '' ? value : fallback) + d) * 100) / 100))
}

/** Número grande con botones − / + debajo (no hace falta abrir el teclado) */
function Stepper({ label, value, placeholder, step, inputMode, onChange, wide }) {
  const btn = 'grid h-12 flex-1 place-items-center rounded-xl bg-card2 text-zinc-100 active:bg-neon active:text-black'
  const input = (
    <input type="number" inputMode={inputMode} step="any" min="0" aria-label={label} value={value} placeholder={placeholder || '0'}
      onFocus={(e) => e.target.select()} onChange={(e) => onChange(e.target.value)}
      className={cn('h-14 min-w-0 rounded-xl border border-line bg-bg text-center text-3xl font-black tabular-nums outline-none focus:border-neon placeholder:text-zinc-400', wide ? 'flex-[2]' : 'w-full')} />
  )
  const minus = <button type="button" aria-label={`Restar ${label}`} onClick={() => onChange(bump(value, placeholder, -step))} className={cn(btn, wide && 'h-14')}><Minus size={22} strokeWidth={3} /></button>
  const plus = <button type="button" aria-label={`Sumar ${label}`} onClick={() => onChange(bump(value, placeholder, step))} className={cn(btn, wide && 'h-14')}><Plus size={22} strokeWidth={3} /></button>
  return (
    <div className="min-w-0">
      <span className="mb-1 block text-center text-xs font-semibold text-zinc-400">{label}</span>
      {wide ? <div className="flex gap-1.5">{minus}{input}{plus}</div> : <>{input}<div className="mt-1.5 flex gap-1.5">{minus}{plus}</div></>}
    </div>
  )
}

/** Fila de una serie que no es la actual: hecha (con ajuste rápido) o pendiente */
function SetRow({ s, label, d, mode, onOpen, onChange }) {
  const kg = s.kg !== '' ? s.kg : d.kg, reps = s.reps !== '' ? s.reps : d.reps
  const step = mode === 'time' ? 5 : 1
  const small = 'grid h-11 w-10 shrink-0 place-items-center rounded-lg bg-card2 text-zinc-200 active:bg-neon active:text-black'
  return (
    <div className={cn('flex min-h-14 items-center gap-1.5 py-1.5')}>
      <button onClick={onOpen} aria-label={`Abrir ${label}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left">
        <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black', s.done ? 'bg-neon text-black' : isWarm(s) ? 'bg-yellow-400/15 text-yellow-400' : 'bg-card2 text-zinc-400')}>
          {s.done ? <Check size={16} strokeWidth={4} /> : isWarm(s) ? <Flame size={14} /> : label.replace(/\D/g, '')}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-zinc-400">{label}{s.done && s.pr && <span className="flex items-center gap-1 rounded bg-yellow-400 px-1.5 text-xs font-black text-black"><Trophy size={11} />PR</span>}</span>
          <span className={cn('block truncate font-bold tabular-nums', !s.done && 'text-zinc-400')}>{num(kg) || num(reps) ? fmtMark(kg, reps, mode) : 'Pendiente'}</span>
        </span>
      </button>
      {s.done && mode !== 'cycle' ? (
        <>
          <button onClick={() => onChange({ reps: bump(reps, 0, -step) })} aria-label={`${label}: restar ${step}`} className={small}><Minus size={18} strokeWidth={3} /></button>
          <button onClick={() => onChange({ reps: bump(reps, 0, step) })} aria-label={`${label}: sumar ${step}`} className={small}><Plus size={18} strokeWidth={3} /></button>
        </>
      ) : <ChevronRight size={18} className="shrink-0 text-zinc-400" />}
    </div>
  )
}

export default function ExerciseCard({ ex, index, sets, prev, editing, current, onChange, onToggle, onBar, onEdit, onGuide, onAdd, onRemove, onApplyKg, onCopy, live, onStart, onFinish, onCancel }) {
  const [userOpen, setUserOpen] = useState(null)
  const [picked, setPicked] = useState(null)
  const [ask, setAsk] = useState(null) // falta el peso: acción que se quedó esperando
  const doneCount = sets.filter((s) => s.done).length
  useEffect(() => { setPicked(null); setAsk(null) }, [doneCount, sets.length]) // al completar una serie se pasa a la siguiente
  useEffect(() => { setUserOpen(null) }, [current])
  // "Va sin peso": se sigue cuando el 0 ya está guardado
  useEffect(() => { if (ask?.ok) { const { i } = ask; setAsk(null); ask.mode === 'mark' ? onToggle(i) : onStart(i) } }, [ask]) // eslint-disable-line react-hooks/exhaustive-deps

  const t = parseTarget(ex.reps)
  const timed = t.mode === 'time', cycle = t.mode === 'cycle'
  const prevText = prev ? formatPrev(prev, t.mode) : null
  const workDone = sets.filter((s) => s.done && !isWarm(s)).length
  const complete = workDone >= ex.sets
  const canGoUp = workDone === 0 && shouldProgress(ex, prev)
  const suggested = canGoUp ? Math.max(...prev.map((s) => num(s.kg))) + 2.5 : 0
  const progress = canGoUp && sets.some((s) => !isWarm(s) && num(s.kg) !== suggested) // se oculta al aplicarlo
  const open = !!live || (userOpen ?? current)
  const next = sets.findIndex((s) => !s.done)
  const active = live ? live.i : picked ?? next
  let wi = -1
  // Con carga y sin peso apuntado se pregunta antes; un "0" puesto a propósito vale
  const guard = (s, d, i, mode) => {
    const kg = s.kg !== '' ? s.kg : d.kg
    if (needsWeight(ex) && !isWarm(s) && kg !== '0' && !num(kg)) setAsk({ i, mode })
    else if (mode === 'mark') onToggle(i)
    else onStart(i)
  }

  return (
    <Card className={cn('p-3.5 transition-colors', complete ? 'border-neon/50' : open && 'border-zinc-600')}>
      <div className="flex items-center gap-2">
        <button onClick={() => setUserOpen(!open)} className="flex min-h-12 min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={open}>
          <div className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-black', complete ? 'bg-neon text-black' : 'bg-card2 text-zinc-100')}>
            {complete ? <Check size={18} strokeWidth={4} /> : index + 1}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className={cn('font-bold leading-snug', open ? 'text-[17px]' : 'line-clamp-2')}>{ex.name}</h2>
            {!open && <div className="mt-0.5 text-sm text-zinc-400">{ex.sets} × {ex.reps}{workDone > 0 && <span className="font-bold text-neon"> · {Math.min(workDone, ex.sets)}/{ex.sets} hechas</span>}</div>}
          </div>
          {!editing && <ChevronDown size={20} className={cn('shrink-0 text-zinc-400 transition-transform', open && 'rotate-180')} />}
        </button>
        {editing && <button onClick={onEdit} aria-label={`Editar ${ex.name}`} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-fire text-black active:scale-95"><Pencil size={20} /></button>}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge className="bg-card2 text-zinc-100">{ex.sets} × {ex.reps}</Badge>
              {ex.bench && <Badge className="bg-card2 text-zinc-100">{ex.bench}</Badge>}
              <Badge className="bg-card2 text-zinc-300">Descanso {ex.rest} s</Badge>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="min-w-0 text-sm text-zinc-400">
                {prevText ? <>Última vez: <span className="font-semibold text-zinc-200">{prevText}</span></> : 'Primera vez: apunta tu peso'}
              </div>
              <button onClick={onGuide} aria-label="Cómo se hace" className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-card2 px-3 text-sm font-bold text-zinc-100 active:scale-95">
                <CircleHelp size={17} /> Guía
              </button>
            </div>
            {progress && (
              <button onClick={() => onApplyKg(suggested)} className="mt-2 flex min-h-12 w-full items-center gap-2.5 rounded-xl bg-card2 px-3 py-2 text-left text-sm active:scale-[.98]">
                <TrendingUp size={20} className="shrink-0 text-neon" />
                <span className="flex-1"><b>¡Sube de peso!</b> <span className="text-zinc-300">Llegaste al tope en todas.</span></span>
                <span className="shrink-0 rounded-lg bg-neon/15 px-2.5 py-1.5 font-black text-neon">Usar {fmtKg(suggested)} kg</span>
              </button>
            )}

            <div className="mt-3 divide-y divide-line border-t border-line">
              {sets.map((s, i) => {
                const warm = isWarm(s)
                if (!warm) wi++
                const d = setDefaults(ex, sets, i, prev)
                const extra = !warm && wi >= ex.sets
                const label = warm ? 'Calentamiento' : `Serie ${wi + 1}`
                const L = live && live.i === i ? live : null
                if (i !== active) return <SetRow key={i} s={s} label={label} d={d} mode={t.mode} onOpen={() => !live && setPicked(i)} onChange={(p) => onChange(i, p)} />

                return (
                  <div key={i} id={L ? 'set-live' : undefined}
                    className={cn(L ? 'rounded-2xl bg-fire/10 p-3' : 'py-2', L?.phase === 'run' && 'live-glow')}>
                    <div className="mb-2 flex items-center gap-2">
                      <span className={cn('flex items-center gap-1.5 font-black', warm ? 'text-yellow-400' : 'text-zinc-100')}>
                        {warm && <Flame size={16} />}{label}{!warm && !extra && <span className="font-semibold text-zinc-400">de {ex.sets}</span>}
                      </span>
                      {s.done && s.pr && <span className="flex items-center gap-1 rounded-md bg-yellow-400 px-2 py-0.5 text-xs font-black text-black"><Trophy size={13} /> NUEVO PR</span>}
                      {!L && picked !== null && <button onClick={() => setPicked(null)} className="ml-auto h-9 px-2 text-sm font-bold text-zinc-400">Cerrar</button>}
                    </div>

                    {L?.phase === 'count' ? (
                      <div className="flex items-center gap-2">
                        <div className="flex h-28 flex-1 items-center justify-center rounded-xl bg-fire/15" aria-live="assertive">
                          <AnimatePresence mode="popLayout">
                            <motion.span key={L.n} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
                              className="text-7xl font-black text-fire">{L.n}</motion.span>
                          </AnimatePresence>
                        </div>
                        <button onClick={onCancel} className="h-28 w-24 rounded-xl bg-card2 text-sm font-bold text-zinc-300 active:scale-95">Cancelar</button>
                      </div>
                    ) : L?.phase === 'run' ? (
                      <>
                        <div className="py-1 text-center">
                          <div className="text-sm font-bold text-fire">{L.target ? 'Aguanta' : 'Bajo tensión'}</div>
                          <div className="text-6xl font-black leading-tight">{L.target ? <Clock t0={L.t0} total={L.target} /> : <Clock t0={L.t0} />}</div>
                          <div className="text-sm text-zinc-300">
                            Objetivo: {L.target ? `${L.target} s` : <>{num(s.kg !== '' ? s.kg : d.kg) > 0 && `${fmtKg(num(s.kg !== '' ? s.kg : d.kg))} kg × `}{ex.reps}</>}
                          </div>
                        </div>
                        <button onClick={onFinish} className="mt-2 flex h-20 w-full items-center justify-center gap-2 rounded-xl bg-fire text-xl font-black text-black active:scale-[.98]">
                          <Square size={22} fill="currentColor" /> TERMINAR SERIE
                        </button>
                        <button onClick={onCancel} className="mt-1 h-11 w-full text-sm font-semibold text-zinc-400">Cancelar sin guardar</button>
                      </>
                    ) : (
                      <>
                        {timed ? (
                          <Stepper wide label={s.done ? 'Segundos aguantados' : 'Segundos a aguantar'} value={s.reps} placeholder={d.reps} step={5} inputMode="numeric" onChange={(v) => onChange(i, { reps: v })} />
                        ) : cycle ? (
                          <>
                            <Stepper wide label="Peso (kg)" value={s.kg} placeholder={num(d.kg) || d.kg === '0' ? d.kg : '—'} step={2.5} inputMode="decimal" onChange={(v) => onChange(i, { kg: v })} />
                            <p className="mt-2 text-center text-sm text-zinc-400">Esta serie es <b className="text-zinc-100">{t.max} {t.max === 1 ? 'ciclo completo' : 'ciclos completos'}</b></p>
                          </>
                        ) : (
                          <div className="grid grid-cols-2 gap-3">
                            <Stepper label="Peso (kg)" value={s.kg} placeholder={num(d.kg) || d.kg === '0' ? d.kg : '—'} step={2.5} inputMode="decimal" onChange={(v) => onChange(i, { kg: v })} />
                            <Stepper label={t.mode === 'fail' ? 'Reps (al fallo)' : `Reps (${ex.reps})`} value={s.reps} placeholder={d.reps} step={1} inputMode="numeric" onChange={(v) => onChange(i, { reps: v })} />
                          </div>
                        )}
                        {ask?.i === i && !num(s.kg) && (
                          <div role="alert" ref={showAlert} className="mt-3 rounded-xl border border-fire/60 bg-fire/10 p-3">
                            <p className="text-sm"><b>Falta el peso.</b> Apúntalo arriba o arma la barra; así cuenta para tus récords.</p>
                            <div className="mt-2.5 flex gap-2">
                              <button onClick={() => { setAsk(null); onBar(i) }} className="h-11 flex-1 rounded-xl bg-fire text-sm font-black text-black active:scale-95">Armar barra</button>
                              <button onClick={() => { onChange(i, { kg: '0' }); setAsk({ ...ask, ok: true }) }} className="h-11 flex-1 rounded-xl bg-card2 text-sm font-bold active:scale-95">Va sin peso</button>
                            </div>
                          </div>
                        )}
                        {s.done ? (
                          <button onClick={() => onToggle(i)} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-card2 font-bold text-zinc-200 active:scale-[.98]">
                            <Undo2 size={18} /> Desmarcar serie{s.tut ? ` (${s.tut} s)` : ''}
                          </button>
                        ) : (
                          <div className="mt-3 flex gap-2">
                            <button onClick={() => guard(s, d, i, 'start')} aria-label={`Iniciar ${label}`}
                              className="flex h-16 flex-1 items-center justify-center gap-2 rounded-xl bg-neon text-xl font-black text-black active:scale-[.98]">
                              <Play size={24} fill="currentColor" /> INICIAR
                            </button>
                            <button onClick={() => guard(s, d, i, 'mark')} aria-label={`Marcar ${label} hecha sin cronómetro`}
                              className="flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-neon/50 text-xs font-bold text-neon active:bg-neon active:text-black">
                              <Check size={24} strokeWidth={3} />Ya la hice
                            </button>
                          </div>
                        )}
                        <div className="mt-2 flex gap-2">
                          {!timed && <button onClick={() => onBar(i)} aria-label="Armar barra" className="flex h-11 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-card2 px-2 text-sm font-bold text-zinc-100 active:scale-95"><Dumbbell size={16} /> Discos</button>}
                          {!timed && !s.done && <button onClick={() => onCopy(i)} aria-label="Copiar serie anterior" className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-card2 px-2 text-sm font-bold text-zinc-100 active:scale-95"><Copy size={16} /> Copiar</button>}
                          {(warm || extra) && <button onClick={() => onRemove(i)} aria-label={`Quitar ${label}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-950 text-red-400"><X size={18} /></button>}
                        </div>
                        <select value={s.tech} onChange={(e) => onChange(i, { tech: e.target.value })} aria-label="Ritmo de la serie"
                          className={cn('mt-2 h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm', warm ? 'text-yellow-400' : s.tech !== 'Normal' ? 'text-zinc-100' : 'text-zinc-400')}>
                          {TECHNIQUES.map((x) => <option key={x} value={x}>{x === 'Normal' ? 'Ritmo normal' : x}</option>)}
                        </select>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
            {!live && (
              <div className="mt-2 flex gap-2">
                <button onClick={() => onAdd('warm')} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-yellow-400 active:bg-card2"><Flame size={16} /> Calentamiento</button>
                <button onClick={() => onAdd('extra')} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-zinc-400 active:bg-card2"><Plus size={16} /> Serie extra</button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  )
}

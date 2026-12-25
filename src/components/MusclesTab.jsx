import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Dumbbell, Trophy } from 'lucide-react'
import BodyMap from './BodyMap'
import { Badge, Card, cn } from '../ui'
import { MUSCLES, MUSCLE_IDS, dayMuscles, musclesFor, weekMuscleLoad } from '../muscles'
import { bestRecords, fmtMark, parseTarget } from '../utils'

export const dayStates = (day) => {
  const dm = dayMuscles(day)
  return Object.fromEntries(MUSCLE_IDS.map((id) => [id, { kind: dm[id] || 'none' }]))
}

export default function MusclesTab({ state, mapDay, setMapDay }) {
  const { routine, sessions } = state
  const [sel, setSel] = useState(null)
  const day = routine.find((d) => d.id === mapDay)
  const load = useMemo(() => weekMuscleLoad(sessions, routine), [sessions, routine])

  const states = useMemo(() => {
    if (day) return dayStates(day)
    return Object.fromEntries(MUSCLE_IDS.map((id) => {
      const v = load[id] || 0, g = MUSCLES[id].goal
      return [id, v <= 0 ? { kind: 'none' } : v >= g ? { kind: 'done' } : { kind: 'progress', ratio: v / g }]
    }))
  }, [day, load])

  const related = useMemo(() => {
    if (!sel) return []
    const best = bestRecords(sessions)
    return routine.flatMap((d) => d.exercises.map((ex) => {
      const m = musclesFor(ex)
      const role = m.primary.includes(sel) ? 'Principal' : m.secondary.includes(sel) ? 'Secundario' : null
      return role && { ex, role, day: d, record: best[ex.id] }
    })).filter(Boolean).sort((a, b) => (a.role === 'Principal' ? 0 : 1) - (b.role === 'Principal' ? 0 : 1))
  }, [sel, routine, sessions])

  return (
    <div className="space-y-4">
      <h1 className="safe-t pt-3 text-2xl font-black">Músculos</h1>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-card p-1">
        {[['Semana', !day, () => setMapDay(null)], ['Por día', !!day, () => setMapDay(mapDay || routine[0].id)]].map(([l, on, fn]) => (
          <button key={l} onClick={fn} className={cn('h-11 rounded-lg font-bold transition-colors', on ? 'bg-neon text-black' : 'text-zinc-400')}>{l}</button>
        ))}
      </div>
      {day && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {routine.map((d) => (
            <button key={d.id} onClick={() => setMapDay(d.id)}
              className={cn('h-12 min-w-12 shrink-0 rounded-xl px-3 font-black', d.id === day.id ? 'bg-fire text-black' : 'bg-card text-zinc-300')}>{d.weekday.slice(0, 3)}</button>
          ))}
        </div>
      )}

      <Card className="bg-bg p-3">
        <div className="mb-1 text-center text-sm font-bold">
          {day ? <>{day.weekday} · <span className="text-fire">{day.title}</span></> : 'Series ponderadas de esta semana'}
        </div>
        <div className="grid grid-cols-2 gap-1">
          {['front', 'back'].map((v) => (
            <div key={v} className="flex flex-col items-center">
              <BodyMap view={v} states={states} selected={sel} onSelect={setSel} width={168} />
              <span className="mt-1 text-xs font-black uppercase tracking-[0.25em] text-zinc-500">{v === 'front' ? 'Frente' : 'Espalda'}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-zinc-400">
          {(day
            ? [['#22c55e', 'Principal'], ['rgba(34,197,94,.4)', 'Secundario'], ['#2d2d35', 'No se trabaja']]
            : [['#2d2d35', 'Sin entrenar'], ['rgba(34,197,94,.55)', 'En progreso'], ['#22c55e', 'Objetivo cumplido']]
          ).map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{ background: c }} />{l}</span>)}
        </div>
      </Card>

      <AnimatePresence mode="wait">
        {sel ? (
          <motion.div key={sel} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            <Card className="border-neon/40 p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <h2 className="text-lg font-black">{MUSCLES[sel].label}</h2>
                <button onClick={() => setSel(null)} className="text-xs font-bold text-zinc-400">Cerrar</button>
              </div>
              <div className="mb-3 text-xs text-zinc-400">
                Esta semana: <span className="font-bold text-neon">{Math.round((load[sel] || 0) * 10) / 10}</span> / {MUSCLES[sel].goal} series ponderadas
              </div>
              {related.length ? (
                <ul className="space-y-2">
                  {related.map(({ ex, role, day: d, record }) => (
                    <li key={ex.id} className="flex items-center gap-3 rounded-xl bg-bg p-3">
                      <Dumbbell size={18} className={role === 'Principal' ? 'text-neon' : 'text-zinc-500'} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold leading-snug">{ex.name}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Badge className={role === 'Principal' ? 'bg-neon/15 text-neon' : 'bg-card2 text-zinc-300'}>{role}</Badge>
                          <Badge className="bg-card2 text-zinc-300">{d.weekday.slice(0, 3)} · {ex.sets}×{ex.reps}</Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-1 text-[11px] uppercase text-zinc-500"><Trophy size={11} /> Récord</div>
                        <div className="font-black tabular-nums">{record ? fmtMark(record.kg, record.reps, parseTarget(ex.reps).mode) : '—'}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-zinc-500">Ningún ejercicio de tu rutina trabaja este músculo.</p>}
            </Card>
          </motion.div>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center text-sm text-zinc-500">
            Toca un músculo para ver tus ejercicios y tu récord.
          </motion.p>
        )}
      </AnimatePresence>

      {!day && (
        <Card className="p-4">
          <h2 className="mb-3 font-bold">Resumen semanal</h2>
          <div className="space-y-2.5">
            {[...MUSCLE_IDS].sort((a, b) => (load[b] || 0) / MUSCLES[b].goal - (load[a] || 0) / MUSCLES[a].goal).map((id) => {
              const v = load[id] || 0, g = MUSCLES[id].goal, p = Math.min(100, (v / g) * 100)
              return (
                <button key={id} onClick={() => setSel(id)} className="block w-full text-left">
                  <div className="mb-1 flex justify-between text-sm"><span className={v >= g ? 'font-bold text-neon' : ''}>{MUSCLES[id].short}</span><span className="text-xs text-zinc-400">{Math.round(v * 10) / 10}/{g}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-bg"><motion.div className={cn('h-full rounded-full', v >= g ? 'bg-neon shadow-[0_0_10px_#22c55e]' : 'bg-green-700')} initial={false} animate={{ width: `${p}%` }} /></div>
                </button>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}

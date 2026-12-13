import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCheck, ChevronRight, Pencil, Plus, Snowflake } from 'lucide-react'
import ExerciseCard from './ExerciseCard'
import ExerciseEditor from './ExerciseEditor'
import BarBuilder from './BarBuilder'
import GuideSheet from './GuideSheet'
import RankCard from './RankCard'
import BodyMap from './BodyMap'
import { dayStates } from './MusclesTab'
import { askConfirm, notify } from '../dialog'
import { Button, Card, Sheet, cn } from '../ui'
import { MUSCLES, dayMuscles, exerciseRecord } from '../muscles'
import { buzz, celebrate, computeRank, emptySet, fillSets, fmtKg, isWork, num, parseTarget, uid, unlockAudio, weekInfo, weekStart } from '../utils'

const variants = {
  enter: (d) => ({ opacity: 0, x: d * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (d) => ({ opacity: 0, x: d * -36 }),
}

export default function DayView({ state, setState, dayId, setDayId, startTimer, onCelebrate, onOpenMap, onToast }) {
  const { routine, sessions, drafts, settings, achievements = [] } = state
  const idx = Math.max(0, routine.findIndex((d) => d.id === dayId))
  const day = routine[idx]
  const draft = drafts[day.id] || {}
  const [editing, setEditing] = useState(false)
  const [edit, setEdit] = useState(null)
  const [guide, setGuide] = useState(null)
  const [bar, setBar] = useState(null) // { ex, i, kg }
  const prevIdx = useRef(idx)
  const prShown = useRef({})
  const touch = useRef(null)
  const dir = idx >= prevIdx.current ? 1 : -1
  useEffect(() => { prevIdx.current = idx }, [idx])

  /** Series de trabajo de la última sesión (sin calentamientos) */
  const lastSets = (exId) => {
    for (let i = sessions.length - 1; i >= 0; i--) {
      const w = (sessions[i].entries[exId] || []).filter(isWork)
      if (w.length) return w
    }
    return null
  }

  const patchDraft = (fn) => setState((s) => ({ ...s, drafts: { ...s.drafts, [day.id]: fn(s.drafts[day.id] || {}) } }))
  const setsOf = (ex) => fillSets(draft[ex.id], ex.sets)

  const changeSet = (ex, i, patch) =>
    patchDraft((d) => ({ ...d, [ex.id]: fillSets(d[ex.id], ex.sets).map((x, k) => (k === i ? { ...x, ...patch } : x)) }))

  const addSet = (ex, kind) =>
    patchDraft((d) => {
      const cur = fillSets(d[ex.id], ex.sets)
      return { ...d, [ex.id]: kind === 'warm' ? [{ ...emptySet(), tech: 'Calentamiento' }, ...cur] : [...cur, emptySet()] }
    })
  const removeSet = (ex, i) => patchDraft((d) => ({ ...d, [ex.id]: fillSets(d[ex.id], ex.sets).filter((_, k) => k !== i) }))

  const applyKg = (ex, kg) =>
    patchDraft((d) => ({ ...d, [ex.id]: fillSets(d[ex.id], ex.sets).map((x) => (x.done || x.tech === 'Calentamiento' ? x : { ...x, kg: String(kg) })) }))

  const toggle = (ex, i) => {
    const all = setsOf(ex)
    const cur = all[i]
    if (cur.done) return changeSet(ex, i, { done: false })
    unlockAudio(); buzz(18)
    const warm = cur.tech === 'Calentamiento'
    const prev = lastSets(ex.id) || []
    const wi = all.slice(0, i).filter((s) => s.tech !== 'Calentamiento').length
    const before = [...all.slice(0, i)].reverse().find((s) => s.done && (s.tech === 'Calentamiento') === warm)
    const ref = before || (warm ? null : prev[wi] || prev[prev.length - 1])
    const t = parseTarget(ex.reps)
    const kg = cur.kg !== '' ? cur.kg : ref?.kg ?? ''
    const reps = cur.reps !== '' ? cur.reps : ref?.reps ?? (t.max ? String(t.max) : '')
    changeSet(ex, i, { done: true, kg, reps })
    startTimer(warm ? Math.min(ex.rest, 30) : ex.rest)

    // Récord personal al instante
    const rec = exerciseRecord(sessions, ex.id)
    if (!warm && rec > 0 && num(kg) > rec && num(kg) > (prShown.current[ex.id] || 0)) {
      prShown.current[ex.id] = num(kg)
      celebrate(true)
      onToast(`¡Nuevo récord en ${ex.name}: ${fmtKg(num(kg))} kg!`)
    }
  }

  const workDone = (e) => Math.min(e.sets, setsOf(e).filter((s) => s.done && s.tech !== 'Calentamiento').length)
  const totalSets = day.exercises.reduce((a, e) => a + e.sets, 0)
  const doneSets = day.exercises.reduce((a, e) => a + workDone(e), 0)
  const anyDone = day.exercises.some((e) => setsOf(e).some((s) => s.done))

  const finish = async () => {
    if (!anyDone) return notify('Marca al menos una serie como completada.')
    if (!(await askConfirm(`¿Finalizar y guardar la sesión? (${doneSets}/${totalSets} series)`, { confirmText: 'Guardar' }))) return
    const entries = {}
    for (const e of day.exercises) {
      const sets = setsOf(e).filter((s) => s.done || s.kg !== '' || s.reps !== '')
      if (sets.length) entries[e.id] = sets
    }
    const session = { id: uid(), date: new Date().toISOString(), dayId: day.id, entries }
    const all = [...sessions, session]

    const before = computeRank(sessions.length), after = computeRank(all.length)
    const wk = weekStart(session.date)
    const week = weekInfo(all, routine, settings.weekMin)
    const newAch = []
    let cel = null
    if (after.index > before.index) {
      newAch.push({ id: uid(), type: 'rank', rank: after.level, name: after.name, date: session.date })
      cel = { kind: 'rank', level: after.level, title: '¡Nuevo rango!', subtitle: after.name }
    }
    if (week.perfectNow && !achievements.some((a) => a.type === 'week' && a.week === wk)) {
      newAch.push({ id: uid(), type: 'week', week: wk, date: session.date })
      cel = cel
        ? { ...cel, extra: `¡Y completaste los ${routine.length} días de la semana!` }
        : { kind: 'week', title: '¡Semana completa!', subtitle: `Entrenaste los ${routine.length} días`, extra: 'Insignia desbloqueada' }
    }
    setState((s) => {
      const nd = { ...s.drafts }; delete nd[day.id]
      return { ...s, sessions: [...s.sessions, session], drafts: nd, achievements: [...(s.achievements || []), ...newAch] }
    })
    prShown.current = {}
    if (cel) onCelebrate(cel)
  }

  const saveEx = (f) => {
    const { isNew, ...ex } = f
    setState((s) => ({
      ...s,
      routine: s.routine.map((d) => d.id !== day.id ? d : {
        ...d, exercises: isNew ? [...d.exercises, ex] : d.exercises.map((e) => (e.id === ex.id ? ex : e)),
      }),
    }))
    setEdit(null)
  }
  const delEx = (id) => {
    setState((s) => ({ ...s, routine: s.routine.map((d) => d.id !== day.id ? d : { ...d, exercises: d.exercises.filter((e) => e.id !== id) }) }))
    setEdit(null)
  }

  // Deslizar para cambiar de día
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, ok: !e.target.closest('input,select,textarea,[data-noswipe]') } }
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null
    if (!s?.ok) return
    const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y
    if (Math.abs(dx) > 90 && Math.abs(dy) < 45) {
      const n = routine[idx + (dx < 0 ? 1 : -1)]
      if (n) setDayId(n.id)
    }
  }

  const week = weekInfo(sessions, routine, settings.weekMin)
  const deload = week.streak > 0 && week.streak % 6 === 0 && settings.deloadDismiss !== week.thisKey
  const states = dayStates(day)
  const mainMuscles = Object.entries(dayMuscles(day)).filter(([, k]) => k === 'primary').map(([id]) => MUSCLES[id].short)

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div data-noswipe className="no-scrollbar safe-t sticky top-0 z-20 -mx-4 flex gap-2 overflow-x-auto bg-bg/95 px-4 pb-3 pt-3 backdrop-blur">
        {routine.map((d, i) => (
          <motion.button key={d.id} whileTap={{ scale: 0.93 }} onClick={() => setDayId(d.id)}
            className={cn('h-14 min-w-14 shrink-0 rounded-xl px-3 text-center leading-tight', d.id === day.id ? 'bg-neon text-black' : 'bg-card text-zinc-300')}>
            <div className="text-[10px] font-bold uppercase opacity-80">{d.weekday.slice(0, 3)}</div>
            <div className="text-lg font-black">D{i + 1}</div>
          </motion.button>
        ))}
      </div>

      {deload && (
        <Card className="mb-4 border-sky-400/40 bg-sky-400/10 p-3">
          <div className="flex items-start gap-3">
            <Snowflake className="mt-0.5 shrink-0 text-sky-300" />
            <div className="flex-1 text-sm">
              <div className="font-bold text-sky-200">Semana de descarga recomendada</div>
              <p className="mt-0.5 text-zinc-300">Llevas {week.streak} semanas seguidas entrenando. Esta semana baja las cargas ~10 % y haz 1-2 series menos por ejercicio para recuperar.</p>
              <button onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, deloadDismiss: week.thisKey } }))} className="mt-2 h-9 rounded-lg bg-sky-400/20 px-3 font-bold text-sky-200">Entendido</button>
            </div>
          </div>
        </Card>
      )}

      <RankCard state={state} compact />

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={day.id} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.18 }}>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <div className="text-sm font-bold uppercase tracking-wider text-fire">{day.weekday}</div>
              <h1 className="text-2xl font-black leading-tight">{day.title}</h1>
            </div>
            <button onClick={() => setEditing((v) => !v)}
              className={cn('flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold active:scale-95', editing ? 'bg-fire text-black' : 'bg-card text-zinc-300')}>
              <Pencil size={16} />{editing ? 'Listo' : 'Editar'}
            </button>
          </div>

          <button onClick={() => onOpenMap(day.id)} className="mb-4 block w-full text-left">
            <Card className="flex items-center gap-3 bg-bg p-3">
              <div className="flex shrink-0 gap-0.5">
                <BodyMap view="front" states={states} width={58} />
                <BodyMap view="back" states={states} width={58} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">Músculos de hoy</div>
                <div className="mt-0.5 text-sm text-neon">{mainMuscles.join(' · ') || '—'}</div>
                <div className="mt-1 flex gap-3 text-[11px] text-zinc-500">
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-neon" />Principal</span>
                  <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: 'rgba(34,197,94,.4)' }} />Secundario</span>
                </div>
              </div>
              <ChevronRight className="shrink-0 text-zinc-500" />
            </Card>
          </button>

          <div className="mb-4 h-2 overflow-hidden rounded-full bg-card">
            <motion.div className="h-full bg-neon" animate={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }} transition={{ duration: 0.4 }} />
          </div>

          <div className="space-y-4">
            {day.exercises.map((ex, i) => (
              <ExerciseCard key={ex.id} ex={ex} index={i} editing={editing}
                sets={setsOf(ex)} prev={lastSets(ex.id)}
                onChange={(k, p) => changeSet(ex, k, p)} onToggle={(k) => toggle(ex, k)}
                onEdit={() => setEdit(ex)} onGuide={() => setGuide(ex)}
                onAdd={(kind) => addSet(ex, kind)} onRemove={(k) => removeSet(ex, k)} onApplyKg={(kg) => applyKg(ex, kg)}
                onBar={(k) => setBar({ ex, i: k, kg: num(setsOf(ex)[k].kg) || num(lastSets(ex.id)?.[k]?.kg) || 0 })} />
            ))}
          </div>

          {editing && (
            <Button variant="outline" className="mt-4 w-full border-2 border-dashed border-fire/60 text-fire"
              onClick={() => setEdit({ id: `${day.id}n${uid()}`, name: '', bench: '', sets: 3, reps: '10-12', rest: 60, isNew: true })}>
              <Plus /> Agregar ejercicio
            </Button>
          )}

          <Button className="mt-6 h-16 w-full text-lg" onClick={finish}><CheckCheck /> Finalizar sesión ({doneSets}/{totalSets})</Button>
        </motion.div>
      </AnimatePresence>

      <Sheet open={!!edit} onClose={() => setEdit(null)}>
        {edit && <ExerciseEditor key={edit.id} exercise={edit} onSave={saveEx} onDelete={() => delEx(edit.id)} onClose={() => setEdit(null)} />}
      </Sheet>
      <Sheet open={!!guide} onClose={() => setGuide(null)}>
        {guide && <GuideSheet ex={routine.flatMap((d) => d.exercises).find((e) => e.id === guide.id) || guide} onClose={() => setGuide(null)} />}
      </Sheet>
      <Sheet open={!!bar} onClose={() => setBar(null)}>
        {bar && <BarBuilder key={bar.ex.id + bar.i} initialKg={bar.kg} settings={settings}
          onBarChange={(b) => setState((s) => ({ ...s, settings: { ...s.settings, barKg: b } }))}
          onApply={(kg) => { changeSet(bar.ex, bar.i, { kg: String(kg) }); setBar(null) }} onClose={() => setBar(null)} />}
      </Sheet>
    </div>
  )
}

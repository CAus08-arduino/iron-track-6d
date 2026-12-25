import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, CheckCheck, ChevronRight, Pencil, Plus, Snowflake, TriangleAlert, Volume2, VolumeX } from 'lucide-react'
import ExerciseCard from './ExerciseCard'
import ExerciseEditor from './ExerciseEditor'
import BarBuilder from './BarBuilder'
import GuideSheet from './GuideSheet'
import Forge from './Forge'
import logo from '../assets/logo.webp'
import RankCard from './RankCard'
import WarmupChecklist from './WarmupChecklist'
import SessionSummary from './SessionSummary'
import BodyMap from './BodyMap'
import { dayStates } from './MusclesTab'
import { askConfirm, notify } from '../dialog'
import { isSpeaking, PHRASES, nextDuring, nextFinish, nextStart, primeSpeech, speak, stopSpeak, testVoice, voiceSupported } from '../coach'
import { Button, Card, Sheet, cn } from '../ui'
import { MUSCLES, dayMuscles } from '../muscles'
import { buzz, celebrate, computeRank, tone, emptySet, estimateKcal, heatAt, fillSets, fmtDuration, fmtMark, isWork, num, parseTarget, prCheck, sessionVolume, setDefaults, uid, unlockAudio, weekInfo } from '../utils'

const STALE = 8 * 3600000 // sin actividad en 8 h: es una sesión que se quedó sin guardar

const variants = {
  enter: (d) => ({ opacity: 0, x: d * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (d) => ({ opacity: 0, x: d * -36 }),
}

export default function DayView({ state, setState, dayId, setDayId, startTimer, stopTimer, onCelebrate, onOpenMap, onToast, onLive, timer, setTimer, focus, setFocus }) {
  const { routine, sessions, drafts, settings, achievements = [] } = state
  const idx = Math.max(0, routine.findIndex((d) => d.id === dayId))
  const day = routine[idx]
  const draft = drafts[day.id] || {}
  const [editing, setEditing] = useState(false)
  const [edit, setEdit] = useState(null)
  const [guide, setGuide] = useState(null)
  const [bar, setBar] = useState(null) // { ex, i, kg }
  const [summary, setSummary] = useState(null)
  const [live, setLive] = useState(null) // { exId, i, phase: 'count'|'run', n, t0 }
  const [focusEx, setFocusEx] = useState(null) // último ejercicio tocado: sigue abierto para corregir reps
  const [last, setLast] = useState(null) // { exId, i, heat }: última serie hecha, para corregirla en el descanso
  useEffect(() => { onLive?.(!!live) }, [live, onLive])
  const timers = useRef([])
  const voiceOn = settings.voice !== false && voiceSupported()
  const voiceRef = useRef(voiceOn)
  useEffect(() => { voiceRef.current = voiceOn; if (!voiceOn) stopSpeak() }, [voiceOn])
  const clearLive = () => { timers.current.forEach((x) => { clearTimeout(x); clearInterval(x) }); timers.current = []; stopSpeak() }
  useEffect(() => clearLive, [])
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)) }
  const say = (txt) => { if (voiceRef.current) speak(txt) }

  const startSet = (ex, i) => {
    clearLive(); stopTimer?.()
    unlockAudio(); primeSpeech(voiceRef.current ? PHRASES.ready : ''); buzz(20)
    setLive({ exId: ex.id, i, phase: 'count', n: 3 }); setFocusEx(ex.id); setFocus(true)
    patchDraft((d) => ({ ...d, _start: started(d) }))
    later(() => document.getElementById('set-live')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
    tone(660)
    later(() => { setLive((l) => l && { ...l, n: 2 }); tone(660) }, 1000)
    later(() => { setLive((l) => l && { ...l, n: 1 }); tone(660) }, 2000)
    const tg = parseTarget(ex.reps)
    const timed = tg.mode === 'time' ? num(setsOf(ex)[i].reps) || tg.max : 0 // respeta los segundos que hayas puesto
    later(() => {
      setLive((l) => l && { ...l, phase: 'run', t0: Date.now(), target: timed })
      if (timed) {
        // Cuenta atrás de la serie por tiempo: pitidos en los últimos 3 s y fin automático
        for (const k of [3, 2, 1]) if (timed > k) later(() => tone(660, 0.16, 0.22), (timed - k) * 1000)
        later(() => { tone(988, 0.45, 0.28); finishRef.current?.(ex, i, timed) }, timed * 1000)
      }
      tone(988, 0.45, 0.26); buzz([60, 40, 120])
      say(nextStart())
      // frases cada 8-10 s mientras dura la serie
      const loop = () => later(() => {
        if (voiceRef.current && !isSpeaking()) speak(nextDuring())
        loop()
      }, 8000 + Math.random() * 2000)
      loop()
    }, 3000)
  }
  const finishRef = useRef(null)
  const cancelSet = () => {
    clearLive(); setLive(null)
    if (!anyDone) patchDraft(({ _start, ...d }) => d)
  }
  const finishSet = (ex, i, auto) => {
    const tut = auto || (live?.t0 ? Math.max(1, Math.round((Date.now() - live.t0) / 1000)) : 0)
    clearLive(); setLive(null)
    toggle(ex, i, tut, heatAt(tut, live?.target))
    say(nextFinish())
  }
  const pendingCel = useRef(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t) }, [])
  const prevIdx = useRef(idx)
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
  const lastAct = (d) => d._last || d._start
  const isStale = (d) => !!d._start && Date.now() - lastAct(d) > STALE
  const started = (d) => (d._start && !isStale(d) ? d._start : Date.now())
  const setsOf = (ex) => fillSets(draft[ex.id], ex.sets)

  const changeSet = (ex, i, patch) =>
    patchDraft((d) => {
      const all = fillSets(d[ex.id], ex.sets)
      const sets = all.map((x, k) => {
        if (k !== i) return x
        const y = { ...x, ...patch }
        // Si corriges una serie ya hecha, se vuelve a comprobar si es récord
        if (y.done && x.done) y.pr = y.tech !== 'Calentamiento' && !!prCheck(sessions, ex.id, all.filter((z, n) => n !== i && z.done), y.kg, y.reps)
        return y
      })
      return { ...d, [ex.id]: sets }
    })

  const addSet = (ex, kind) =>
    patchDraft((d) => {
      const cur = fillSets(d[ex.id], ex.sets)
      return { ...d, [ex.id]: kind === 'warm' ? [{ ...emptySet(), tech: 'Calentamiento' }, ...cur] : [...cur, emptySet()] }
    })
  const removeSet = (ex, i) => patchDraft((d) => ({ ...d, [ex.id]: fillSets(d[ex.id], ex.sets).filter((_, k) => k !== i) }))

  const applyKg = (ex, kg) =>
    patchDraft((d) => ({ ...d, [ex.id]: fillSets(d[ex.id], ex.sets).map((x) => (x.done || x.tech === 'Calentamiento' ? x : { ...x, kg: String(kg) })) }))

  const toggle = (ex, i, tut = 0, heat = 0) => {
    const all = setsOf(ex)
    const cur = all[i]
    const t = parseTarget(ex.reps)
    if (cur.done) return changeSet(ex, i, { done: false, pr: false, tut: 0, ...(t.mode === 'time' ? { reps: '' } : {}) })
    unlockAudio(); buzz(18); setFocusEx(ex.id)
    const warm = cur.tech === 'Calentamiento'
    const def = setDefaults(ex, all, i, lastSets(ex.id))
    const kg = t.mode === 'time' ? '' : cur.kg !== '' ? cur.kg : def.kg
    // Por tiempo manda lo que marcó el cronómetro; en lo demás, lo escrito o el valor en gris
    const reps = t.mode === 'time' && tut ? String(tut) : t.mode === 'cycle' ? def.reps : cur.reps !== '' ? cur.reps : def.reps
    const pr = warm ? null : prCheck(sessions, ex.id, all.filter((s, k) => k !== i && s.done), kg, reps)
    const after = all.map((x, k) => (k === i ? { ...x, done: true, kg, reps, pr: !!pr, tut } : x))
    patchDraft((d) => ({ ...d, _start: started(d), _last: Date.now(), [ex.id]: after }))
    setLast({ exId: ex.id, i, heat })
    const next = upNext(ex, after)
    if (next) startTimer(warm ? Math.min(ex.rest, 30) : ex.rest, next)
    else { setFocus(false); onToast('¡Última serie hecha! Pulsa "Finalizar sesión" para guardarla.') }
    if (pr) {
      celebrate(true); buzz([40, 60, 40])
      if (!focus || !next) onToast(`¡Nuevo récord en ${ex.name}: ${fmtMark(kg, reps, t.mode)}!`)
    }
  }

  /** Texto de lo que viene después, para mostrarlo durante el descanso */
  const upNext = (ex, after) => {
    const k = after.findIndex((s) => !s.done)
    if (k >= 0) {
      const d = setDefaults(ex, after, k, lastSets(ex.id)), s = after[k]
      const name = s.tech === 'Calentamiento' ? 'Calentamiento' : `Serie ${after.slice(0, k + 1).filter((x) => x.tech !== 'Calentamiento').length}`
      const kg = s.kg !== '' ? s.kg : d.kg, reps = s.reps !== '' ? s.reps : d.reps
      return num(kg) || num(reps) ? `${name}: ${fmtMark(kg, reps, parseTarget(ex.reps).mode)}` : name
    }
    const at = day.exercises.findIndex((e) => e.id === ex.id)
    const order = [...day.exercises.slice(at + 1), ...day.exercises.slice(0, at)]
    return order.find((e) => workDone(e) < e.sets)?.name
  }

  /** Serie que toca: la siguiente del último ejercicio tocado o, si acabó, la del próximo pendiente */
  const nextSet = () => {
    const from = Math.max(0, day.exercises.findIndex((e) => e.id === (focusEx || last?.exId)))
    for (const e of [...day.exercises.slice(from), ...day.exercises.slice(0, from)]) {
      if (workDone(e) >= e.sets && e.id !== focusEx) continue
      const k = setsOf(e).findIndex((s) => !s.done)
      if (k >= 0) return { ex: e, i: k }
    }
    return null
  }

  const copySet = (ex, i) => {
    const all = setsOf(ex)
    const warm = all[i].tech === 'Calentamiento'
    let ref = [...all.slice(0, i)].reverse().find((s) => (s.tech === 'Calentamiento') === warm && (s.kg !== '' || s.reps !== ''))
    if (!ref && !warm) { const p = lastSets(ex.id); ref = p?.[all.slice(0, i).filter((s) => s.tech !== 'Calentamiento').length] || p?.[p.length - 1] }
    if (!ref) return onToast('No hay una serie anterior que copiar.')
    buzz(10)
    changeSet(ex, i, { kg: String(ref.kg ?? ''), reps: String(ref.reps ?? ''), tech: ref.tech && ref.tech !== 'Calentamiento' ? ref.tech : all[i].tech })
  }

  finishRef.current = finishSet

  const workDone = (e) => Math.min(e.sets, setsOf(e).filter((s) => s.done && s.tech !== 'Calentamiento').length)
  const totalSets = day.exercises.reduce((a, e) => a + e.sets, 0)
  const doneSets = day.exercises.reduce((a, e) => a + workDone(e), 0)
  const anyDone = day.exercises.some((e) => setsOf(e).some((s) => s.done))

  const stale = isStale(draft)
  const current = (day.exercises.find((e) => workDone(e) < e.sets) || {}).id

  const discard = async () => {
    if (!(await askConfirm('¿Descartar esta sesión? Se borran las series marcadas hoy en este día; tu historial no cambia.', { confirmText: 'Descartar', danger: true }))) return
    clearLive(); setLive(null); stopTimer?.()
    setState((s) => { const nd = { ...s.drafts }; delete nd[day.id]; return { ...s, drafts: nd } })
  }

  const finish = async () => {
    if (!anyDone) return notify('Marca al menos una serie como completada.')
    if (live) cancelSet()
    if (!(await askConfirm(`¿Finalizar y guardar la sesión? (${doneSets}/${totalSets} series)`, { confirmText: 'Guardar' }))) return
    clearLive(); setLive(null); stopTimer?.()
    const entries = {}
    for (const e of day.exercises) {
      const sets = setsOf(e).filter((s) => s.done || s.kg !== '' || s.reps !== '')
      if (sets.length) entries[e.id] = sets
    }
    // Una sesión olvidada se guarda con el día y la duración en que se entrenó de verdad
    const end = stale ? lastAct(draft) : Date.now()
    const ms = draft._start && end > draft._start ? Math.min(end - draft._start, 3 * 3600000) : Math.max(15, doneSets * 2.5) * 60000
    const bodyKg = [...(state.body || [])].reverse().find((b) => b.kg)?.kg || 75
    const kcal = estimateKcal(ms, bodyKg)
    const session = { id: uid(), date: new Date(end).toISOString(), dayId: day.id, entries, duration: Math.round(ms / 1000), kcal }
    const prs = day.exercises.filter((e) => (entries[e.id] || []).some((x) => x.pr && isWork(x))).map((e) => e.name)
    const all = [...sessions, session].sort((a, b) => a.date.localeCompare(b.date))

    const before = computeRank(sessions.length), after = computeRank(all.length)
    const week = weekInfo(all, routine, settings.weekMin)
    const newAch = []
    let cel = null
    if (after.index > before.index) {
      newAch.push({ id: uid(), type: 'rank', rank: after.level, name: after.name, date: session.date })
      cel = { kind: 'rank', level: after.level, title: '¡Nuevo rango!', subtitle: after.name }
    }
    if (week.perfectNow && !achievements.some((a) => a.type === 'week' && a.week === week.thisKey)) {
      newAch.push({ id: uid(), type: 'week', week: week.thisKey, days: routine.length, date: session.date })
      cel = cel
        ? { ...cel, extra: `¡Y completaste los ${routine.length} días de la semana!` }
        : { kind: 'week', title: '¡Semana completa!', subtitle: `Entrenaste los ${routine.length} días`, extra: 'Insignia desbloqueada' }
    }
    setState((s) => {
      const nd = { ...s.drafts }; delete nd[day.id]
      return { ...s, sessions: [...s.sessions, session].sort((a, b) => a.date.localeCompare(b.date)), drafts: nd, achievements: [...(s.achievements || []), ...newAch] }
    })
    pendingCel.current = cel
    setSummary({ title: day.title, ms, kcal, volume: Math.round(sessionVolume(session)), sets: day.exercises.reduce((a, e) => a + (entries[e.id] || []).filter(isWork).length, 0), prs })
  }
  const closeSummary = () => {
    setSummary(null)
    if (pendingCel.current) { const c = pendingCel.current; pendingCel.current = null; onCelebrate(c) }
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
    if (live?.exId === id) cancelSet()
    setState((s) => ({ ...s, routine: s.routine.map((d) => d.id !== day.id ? d : { ...d, exercises: d.exercises.filter((e) => e.id !== id) }) }))
    setEdit(null)
  }

  const exOf = (id) => day.exercises.find((e) => e.id === id)
  const openBar = (ex, k) => setBar({ ex, i: k, kg: num(setsOf(ex)[k].kg) || num(setDefaults(ex, setsOf(ex), k, lastSets(ex.id)).kg) })
  const goDay = (id) => {
    if (id === day.id) return
    if (live) return onToast('Termina o cancela la serie antes de cambiar de día.')
    setDayId(id); setLast(null); setFocusEx(null)
  }
  const tabRef = useRef(null)
  useEffect(() => { tabRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' }) }, [dayId])

  // Deslizar para cambiar de día
  const onTouchStart = (e) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY, ok: !e.target.closest('input,select,textarea,[data-noswipe]') } }
  const onTouchEnd = (e) => {
    const s = touch.current; touch.current = null
    if (!s?.ok) return
    const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y
    if (Math.abs(dx) > 90 && Math.abs(dy) < 45) {
      const n = routine[idx + (dx < 0 ? 1 : -1)]
      if (n) goDay(n.id)
    }
  }

  const inSession = !!draft._start && !stale
  const week = weekInfo(sessions, routine, settings.weekMin)
  const deload = week.streak > 0 && week.streak % 6 === 0 && settings.deloadDismiss !== week.thisKey
  const states = dayStates(day)
  const mainMuscles = Object.entries(dayMuscles(day)).filter(([, k]) => k === 'primary').map(([id]) => MUSCLES[id].short)

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div data-noswipe className="safe-t sticky top-0 z-20 -mx-4 mb-3 bg-bg/95 px-4 pt-2 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto">
            {routine.map((d) => {
              const on = d.id === day.id, done = week.thisDays.includes(d.id), going = !!drafts[d.id]?._start
              return (
                <button key={d.id} ref={on ? tabRef : null} onClick={() => goDay(d.id)} aria-pressed={on} aria-label={`${d.weekday}: ${d.title}${done ? ' (hecho esta semana)' : ''}`}
                  className={cn('flex h-13 min-w-10 flex-1 shrink-0 flex-col items-center justify-center rounded-xl active:scale-95', on ? 'bg-zinc-100 text-black' : 'bg-card text-zinc-300')}>
                  <span className="text-sm font-black">{d.weekday.slice(0, 3)}</span>
                  <span className="grid h-4 place-items-center">
                    {done ? <Check size={14} strokeWidth={4} className={on ? 'text-green-700' : 'text-neon'} /> : <i className={cn('h-1.5 w-1.5 rounded-full', going ? 'bg-fire' : on ? 'bg-black/30' : 'bg-zinc-600')} />}
                  </span>
                </button>
              )
            })}
          </div>
          <button disabled={!voiceSupported()} aria-pressed={voiceOn}
            aria-label={voiceOn ? 'Silenciar voz del coach' : 'Activar voz del coach'}
            onClick={() => { const v = !voiceOn; setState((s) => ({ ...s, settings: { ...s.settings, voice: v } })); if (v) testVoice().then((r) => { if (!r.ok) notify(r.msg) }); else stopSpeak() }}
            className={cn('grid h-13 w-12 shrink-0 place-items-center rounded-xl active:scale-95 disabled:opacity-40', voiceOn ? 'bg-card text-zinc-100' : 'bg-card text-zinc-400')}>
            {voiceOn ? <Volume2 size={24} /> : <VolumeX size={24} />}
          </button>
        </div>
        <div className="flex items-center gap-3 py-2 text-xs font-bold tabular-nums text-zinc-400">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-card">
            <motion.div className="h-full rounded-full bg-neon" initial={false} animate={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }} transition={{ duration: 0.4 }} />
          </div>
          <span>{doneSets}/{totalSets} series{inSession && ` · ${fmtDuration(now - draft._start)}`}</span>
        </div>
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

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={day.id} custom={dir} variants={variants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.18 }}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <img src={logo} alt="" width="48" style={{ mixBlendMode: 'lighten' }} height="48" className="h-12 w-12 shrink-0" />
              <h1 className="text-xl leading-[1.05]">{day.title}</h1>
            </div>
            <button onClick={() => setEditing((v) => !v)}
              className={cn('flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-bold active:scale-95', editing ? 'bg-fire text-black' : 'bg-card text-zinc-300')}>
              <Pencil size={16} />{editing ? 'Listo' : 'Editar'}
            </button>
          </div>

          {stale && anyDone && (
            <Card className="mb-3 border-fire/50 bg-fire/10 p-3">
              <div className="flex gap-2.5 text-sm"><TriangleAlert size={20} className="shrink-0 text-fire" />
                <p><b>Sesión sin guardar</b> del {new Date(lastAct(draft)).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}, con {doneSets} {doneSets === 1 ? 'serie hecha' : 'series hechas'}.</p></div>
              <div className="mt-3 flex gap-2">
                <button onClick={finish} className="h-11 flex-1 rounded-xl bg-fire font-black text-black active:scale-95">Guardarla</button>
                <button onClick={discard} className="h-11 flex-1 rounded-xl bg-card2 font-bold active:scale-95">Descartar</button>
              </div>
            </Card>
          )}

          {/* Antes de empezar: rango, músculos y calentamiento. Durante la sesión solo quedan los ejercicios. */}
          {!inSession && (
            <div className="mb-3 space-y-2.5">
              <RankCard state={state} compact />
              <button onClick={() => onOpenMap(day.id)} className="block w-full text-left">
                <Card className="flex items-center gap-3 p-2.5">
                  <div className="flex shrink-0 gap-0.5 rounded-lg bg-bg px-1">
                    <BodyMap view="front" states={states} width={27} />
                    <BodyMap view="back" states={states} width={27} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-zinc-400">Hoy trabajas</div>
                    <div className="text-sm font-bold leading-snug">{mainMuscles.join(', ') || '—'}</div>
                  </div>
                  <ChevronRight className="shrink-0 text-zinc-400" />
                </Card>
              </button>
              <WarmupChecklist checked={draft._warm || []} onToggle={(i) => patchDraft((d) => { const w = [...(d._warm || [])]; w[i] = !w[i]; return { ...d, _warm: w } })} />
            </div>
          )}

          <div className="space-y-2.5">
            {day.exercises.map((ex, i) => (
              <ExerciseCard key={ex.id} ex={ex} index={i} editing={editing} current={live ? live.exId === ex.id : ex.id === current || (ex.id === focusEx && inSession)}
                sets={setsOf(ex)} prev={lastSets(ex.id)}
                onChange={(k, p) => changeSet(ex, k, p)} onToggle={(k) => toggle(ex, k)}
                onEdit={() => setEdit(ex)} onGuide={() => setGuide(ex)}
                onAdd={(kind) => addSet(ex, kind)} onRemove={(k) => removeSet(ex, k)} onApplyKg={(kg) => applyKg(ex, kg)} onCopy={(k) => copySet(ex, k)}
                live={live?.exId === ex.id ? live : null} onStart={(k) => startSet(ex, k)} onFinish={() => finishSet(ex, live.i)} onCancel={cancelSet} onExpand={() => setFocus(true)}
                onBar={(k) => openBar(ex, k)} />
            ))}
          </div>

          {editing && (
            <Button variant="outline" className="mt-4 w-full border-2 border-dashed border-fire/60 text-fire"
              onClick={() => setEdit({ id: `${day.id}n${uid()}`, name: '', bench: '', sets: 3, reps: '10-12', rest: 60, isNew: true })}>
              <Plus /> Agregar ejercicio
            </Button>
          )}

          <Button variant={doneSets >= totalSets && anyDone ? 'default' : 'secondary'} className="cast mt-5 h-16 w-full text-lg" onClick={finish}><CheckCheck /> Finalizar sesión</Button>
          {anyDone && doneSets < totalSets && <p className="mt-2 text-center text-sm text-zinc-400">{totalSets - doneSets === 1 ? 'Te falta 1 serie' : `Te faltan ${totalSets - doneSets} series`}. Puedes finalizar igual.</p>}
          {inSession && !live && <button onClick={discard} className="mt-1 h-11 w-full text-sm font-semibold text-zinc-400">Descartar sesión</button>}
        </motion.div>
      </AnimatePresence>

      {focus && (
        <Forge dayTitle={day.title} doneSets={doneSets} totalSets={totalSets} live={live && { ...live, ex: exOf(live.exId) }} timer={timer}
          last={last && exOf(last.exId) && { ...last, ex: exOf(last.exId) }} next={nextSet()} setsOf={setsOf} lastSets={lastSets}
          onStart={startSet} onMark={(ex, i) => toggle(ex, i)} onFinish={() => finishSet(exOf(live.exId), live.i)} onCancel={cancelSet}
          onChange={changeSet} onSkip={stopTimer} onMore={() => setTimer((t) => t && { ...t, end: t.end + 15000, total: t.total + 15000 })}
          onBar={(ex, i) => openBar(ex, i)} onClose={() => setFocus(false)} />
      )}
      <SessionSummary data={summary} onClose={closeSummary} />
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

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCheck, ChevronRight, Pencil, Plus, Radio, Snowflake, Volume2, VolumeX } from 'lucide-react'
import ExerciseCard from './ExerciseCard'
import ExerciseEditor from './ExerciseEditor'
import BarBuilder from './BarBuilder'
import GuideSheet from './GuideSheet'
import RankCard from './RankCard'
import WarmupChecklist from './WarmupChecklist'
import SessionSummary from './SessionSummary'
import BodyMap from './BodyMap'
import { dayStates } from './MusclesTab'
import { askConfirm, notify } from '../dialog'
import { isSpeaking, nextDuring, nextFinish, nextStart, primeSpeech, speak, stopSpeak, testVoice, voiceSupported } from '../coach'
import { Button, Card, Sheet, cn } from '../ui'
import { MUSCLES, dayMuscles, exerciseRecord } from '../muscles'
import { buzz, celebrate, computeRank, tone, emptySet, estimateKcal, fillSets, fmtDuration, fmtKg, isWork, num, parseTarget, prCheck, sessionVolume, uid, unlockAudio, weekInfo, weekStart } from '../utils'

const variants = {
  enter: (d) => ({ opacity: 0, x: d * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (d) => ({ opacity: 0, x: d * -36 }),
}

export default function DayView({ state, setState, dayId, setDayId, startTimer, stopTimer, onCelebrate, onOpenMap, onToast }) {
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
    unlockAudio(); primeSpeech(voiceRef.current ? '¡Preparado!' : ''); buzz(20)
    setLive({ exId: ex.id, i, phase: 'count', n: 3 })
    tone(660)
    later(() => { setLive((l) => l && { ...l, n: 2 }); tone(660) }, 1000)
    later(() => { setLive((l) => l && { ...l, n: 1 }); tone(660) }, 2000)
    const tg = parseTarget(ex.reps)
    const timed = tg.mode === 'time' ? tg.max : 0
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
  const cancelSet = () => { clearLive(); setLive(null) }
  const finishSet = (ex, i, auto) => {
    const tut = auto || (live?.t0 ? Math.round((Date.now() - live.t0) / 1000) : 0)
    clearLive(); setLive(null)
    toggle(ex, i, tut)
    say(nextFinish())
  }
  const pendingCel = useRef(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t) }, [])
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

  const toggle = (ex, i, tut = 0) => {
    const all = setsOf(ex)
    const cur = all[i]
    if (cur.done) return changeSet(ex, i, { done: false, pr: false, tut: 0 })
    unlockAudio(); buzz(18)
    const warm = cur.tech === 'Calentamiento'
    const prev = lastSets(ex.id) || []
    const wi = all.slice(0, i).filter((s) => s.tech !== 'Calentamiento').length
    const before = [...all.slice(0, i)].reverse().find((s) => s.done && (s.tech === 'Calentamiento') === warm)
    const ref = before || (warm ? null : prev[wi] || prev[prev.length - 1])
    const t = parseTarget(ex.reps)
    const kg = t.mode === 'time' ? '' : cur.kg !== '' ? cur.kg : ref?.kg ?? ''
    // Tiempo -> segundos realmente aguantados (o el objetivo); ciclo -> el ciclo fijo; resto -> lo escrito, la serie anterior o el objetivo
    const reps = cur.reps !== '' ? cur.reps
      : t.mode === 'time' ? String(tut || t.max)
      : t.mode === 'cycle' ? String(t.max)
      : ref?.reps ?? (t.max ? String(t.max) : '')
    const pr = warm ? null : prCheck(sessions, ex.id, all.filter((_, k) => k !== i && all[k].done), kg, reps)
    patchDraft((d) => ({
      ...d, _start: d._start || Date.now(),
      [ex.id]: fillSets(d[ex.id], ex.sets).map((x, k) => (k === i ? { ...x, done: true, kg, reps, pr: !!pr, tut } : x)),
    }))
    startTimer(warm ? Math.min(ex.rest, 30) : ex.rest)
    if (pr) {
      celebrate(true); buzz([40, 60, 40])
      onToast(`🏆 ¡NUEVO PR en ${ex.name}: ${fmtKg(num(kg))} kg × ${num(reps)}!`)
    }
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

  const finish = async () => {
    cancelSet()
    if (!anyDone) return notify('Marca al menos una serie como completada.')
    if (!(await askConfirm(`¿Finalizar y guardar la sesión? (${doneSets}/${totalSets} series)`, { confirmText: 'Guardar' }))) return
    const entries = {}
    for (const e of day.exercises) {
      const sets = setsOf(e).filter((s) => s.done || s.kg !== '' || s.reps !== '')
      if (sets.length) entries[e.id] = sets
    }
    const ms = draft._start ? Math.min(Date.now() - draft._start, 3 * 3600000) : Math.max(15, doneSets * 2.5) * 60000
    const bodyKg = [...(state.body || [])].reverse().find((b) => b.kg)?.kg || 75
    const kcal = estimateKcal(ms, bodyKg)
    const session = { id: uid(), date: new Date().toISOString(), dayId: day.id, entries, duration: Math.round(ms / 1000), kcal }
    const prs = day.exercises.filter((e) => (entries[e.id] || []).some((x) => x.pr && isWork(x))).map((e) => e.name)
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
      <div data-noswipe className="safe-t sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-bg/95 px-4 pb-3 pt-3 backdrop-blur">
        <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {routine.map((d, i) => (
            <motion.button key={d.id} whileTap={{ scale: 0.93 }} onClick={() => setDayId(d.id)}
              className={cn('h-14 min-w-14 shrink-0 rounded-xl px-3 text-center leading-tight', d.id === day.id ? 'bg-neon text-black' : 'bg-card text-zinc-300')}>
              <div className="text-[10px] font-bold uppercase opacity-80">{d.weekday.slice(0, 3)}</div>
              <div className="text-lg font-black">D{i + 1}</div>
            </motion.button>
          ))}
        </div>
        <motion.button whileTap={{ scale: 0.9 }} disabled={!voiceSupported()} aria-pressed={voiceOn}
          aria-label={voiceOn ? 'Silenciar voz del coach' : 'Activar voz del coach'}
          onClick={() => { const v = !voiceOn; setState((s) => ({ ...s, settings: { ...s.settings, voice: v } })); if (v) testVoice().then((r) => { if (!r.ok) notify(r.msg) }); else stopSpeak() }}
          className={cn('grid h-14 w-14 shrink-0 place-items-center rounded-xl border-2 disabled:opacity-40', voiceOn ? 'border-neon bg-neon/15 text-neon' : 'border-line bg-card text-zinc-500')}>
          {voiceOn ? <Volume2 size={26} /> : <VolumeX size={26} />}
        </motion.button>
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

          {draft._start && (
            <div className="mb-3 flex items-center gap-2 rounded-xl border border-neon/30 bg-neon/10 px-3 py-2 text-sm">
              <Radio size={16} className="animate-pulse text-neon" />
              <span className="font-black text-neon">EN VIVO</span>
              <span className="text-zinc-300">{fmtDuration(now - draft._start)}</span>
              {settings.keepAwake && 'wakeLock' in navigator && <span className="ml-auto text-xs text-zinc-400">Pantalla siempre encendida</span>}
            </div>
          )}
          <WarmupChecklist checked={draft._warm || []} onToggle={(i) => patchDraft((d) => { const w = [...(d._warm || [])]; w[i] = !w[i]; return { ...d, _warm: w } })} />

          <div className="space-y-4">
            {day.exercises.map((ex, i) => (
              <ExerciseCard key={ex.id} ex={ex} index={i} editing={editing}
                sets={setsOf(ex)} prev={lastSets(ex.id)}
                onChange={(k, p) => changeSet(ex, k, p)} onToggle={(k) => toggle(ex, k)}
                onEdit={() => setEdit(ex)} onGuide={() => setGuide(ex)}
                onAdd={(kind) => addSet(ex, kind)} onRemove={(k) => removeSet(ex, k)} onApplyKg={(kg) => applyKg(ex, kg)} onCopy={(k) => copySet(ex, k)}
                live={live?.exId === ex.id ? live : null} onStart={(k) => startSet(ex, k)} onFinish={() => finishSet(ex, live.i)} onCancel={cancelSet}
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

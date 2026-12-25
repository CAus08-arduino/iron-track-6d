import { useMemo, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { Card, cn } from '../ui'
import RankCard from './RankCard'
import BodyWeight from './BodyWeight'
import History from './History'
import Records from './Records'
import StreakCalendar from './StreakCalendar'
import { dkey, fmtDate, fmtKg, fmtMark, isWork, num, parseTarget, sessionVolume, trends, weekInfo, weekStart } from '../utils'

const axis = { stroke: '#71717a', fontSize: 11 }
const tip = { contentStyle: { background: '#18181b', border: '1px solid #2c2c33', borderRadius: 12, color: '#fafafa' }, cursor: { fill: '#ffffff10' } }

const VIEWS = [['sum', 'Resumen'], ['rec', 'Récords'], ['body', 'Cuerpo'], ['hist', 'Historial']]
const pick = (on) => cn('h-11 rounded-lg text-sm font-bold transition-colors', on ? 'bg-zinc-100 text-black' : 'text-zinc-300')

/** Respuesta directa a "¿estoy mejorando?": última sesión de cada ejercicio contra la anterior */
function Improving({ sessions, routine, onPick }) {
  const list = useMemo(() => trends(sessions, routine), [sessions, routine])
  const [all, setAll] = useState(false)
  const up = list.filter((x) => x.dir > 0).length
  if (!list.length) return (
    <Card className="p-4">
      <h2 className="text-lg font-black">¿Estoy mejorando?</h2>
      <p className="mt-1 text-sm text-zinc-300">Repite un ejercicio en dos sesiones y aquí verás si subes de peso o de reps.</p>
    </Card>
  )
  const diff = ({ ex, dk, dr, dir }) => {
    if (!dir) return 'Igual'
    const unit = { time: ' s', cycle: ' ciclos' }[parseTarget(ex.reps).mode] || (Math.abs(dr) === 1 ? ' rep' : ' reps')
    return `${dir > 0 ? '+' : '−'}${dk ? `${fmtKg(Math.abs(dk))} kg` : `${Math.abs(dr)}${unit}`}`
  }
  return (
    <Card className="p-4">
      <h2 className="text-lg font-black leading-snug">{up ? `Sí: subiste en ${up} de ${list.length} ${list.length === 1 ? 'ejercicio' : 'ejercicios'}` : 'Esta vez no subiste marcas'}</h2>
      <p className="mt-0.5 text-sm text-zinc-400">Tu última sesión de cada uno, comparada con la anterior.</p>
      <ul className="mt-3 divide-y divide-line border-t border-line">
        {(all ? list : list.slice(0, 5)).map((x) => (
          <li key={x.ex.id}>
            <button onClick={() => onPick(x.ex.id)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold leading-snug">{x.ex.name}</span>
                <span className="text-xs tabular-nums text-zinc-400">{fmtMark(x.prev.kg, x.prev.reps, parseTarget(x.ex.reps).mode)} → {fmtMark(x.last.kg, x.last.reps, parseTarget(x.ex.reps).mode)}</span>
              </span>
              <span className={cn('flex shrink-0 items-center gap-1 font-black tabular-nums', x.dir > 0 ? 'text-neon' : x.dir < 0 ? 'text-fire' : 'text-zinc-400')}>
                {x.dir > 0 ? <TrendingUp size={17} /> : x.dir < 0 ? <TrendingDown size={17} /> : <Minus size={17} />}{diff(x)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.length > 5 && <button onClick={() => setAll((v) => !v)} className="mt-1 h-11 w-full text-sm font-bold text-zinc-300">{all ? 'Ver menos' : `Ver los ${list.length}`}</button>}
    </Card>
  )
}

export default function Stats({ state, setState }) {
  const { sessions, routine, settings } = state
  const exercises = useMemo(() => routine.flatMap((d) => d.exercises.map((e) => ({ ...e, day: d.weekday }))), [routine])
  const [view, setView] = useState('sum')
  const chart = useRef(null)
  const [exId, setExId] = useState('')
  const [metric, setMetric] = useState(0)
  const selId = exId || exercises.find((e) => sessions.some((s) => s.entries[e.id]))?.id || exercises[0]?.id

  const byWeek = useMemo(() => {
    const m = {}
    for (const s of sessions) {
      const k = weekStart(s.date)
      m[k] ||= { count: 0, vol: 0 }
      m[k].count++; m[k].vol += sessionVolume(s)
    }
    return m
  }, [sessions])

  const thisWeek = weekStart(new Date())
  const week = weekInfo(sessions, routine, settings.weekMin)

  const weekly = useMemo(() => {
    const out = []
    const d = new Date(thisWeek + 'T00:00:00')
    d.setDate(d.getDate() - 7 * 7)
    for (let i = 0; i < 8; i++) {
      const k = dkey(d)
      out.push({ name: fmtDate(k + 'T12:00:00'), vol: Math.round(byWeek[k]?.vol || 0) })
      d.setDate(d.getDate() + 7)
    }
    return out
  }, [byWeek, thisWeek])

  const series = useMemo(() => sessions.filter((s) => s.entries[selId]).map((s) => {
    const sets = s.entries[selId].filter(isWork)
    return {
      name: fmtDate(s.date),
      kg: Math.max(0, ...sets.map((x) => num(x.kg))),
      vol: Math.round(sets.reduce((a, x) => a + num(x.kg) * num(x.reps), 0)),
      reps: sets.reduce((a, x) => a + num(x.reps), 0),
      best: Math.max(0, ...sets.map((x) => num(x.reps))),
    }
  }).filter((p) => p.reps > 0), [sessions, selId])

  // Sin peso (plancha, fondos...) se grafica la mejor marca en segundos o reps
  const timed = parseTarget(exercises.find((e) => e.id === selId)?.reps).mode === 'time'
  const noKg = timed || (series.length > 0 && series.every((p) => !p.kg))
  const U = timed ? 's' : 'reps'
  const metrics = noKg ? [['best', timed ? 'Mejor tiempo' : 'Más reps', U], ['reps', timed ? 'Tiempo total' : 'Reps totales', U]] : [['kg', 'Peso máx.', 'kg'], ['vol', 'Volumen', 'kg']]
  const cur = metrics[metric]
  const pickEx = (id) => { setExId(id); setMetric(0); chart.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }

  return (
    <div className="space-y-4">
      <h1 className="pt-3 text-2xl font-black safe-t">Progreso</h1>
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-card p-1">
        {VIEWS.map(([k, l]) => <button key={k} onClick={() => { setView(k); window.scrollTo(0, 0) }} aria-pressed={view === k} className={pick(view === k)}>{l}</button>)}
      </div>

      {view === 'sum' && <>
      <Improving sessions={sessions} routine={routine} onPick={pickEx} />
      <Card className="p-4">
        <h2 className="font-bold">Esta semana: {week.thisDays.length} de {routine.length} días</h2>
        <div className="mt-3 flex gap-1.5">
          {routine.map((d) => <div key={d.id} className={cn('grid h-9 flex-1 place-items-center rounded-lg text-xs font-bold', week.thisDays.includes(d.id) ? 'bg-neon text-black' : 'bg-card2 text-zinc-300')}>{d.weekday.slice(0, 3)}</div>)}
        </div>
      </Card>
      <section ref={chart} className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">Evolución por ejercicio</h2>
        <select value={selId} onChange={(e) => setExId(e.target.value)}
          className="mb-3 h-12 w-full rounded-xl border border-line bg-bg px-3">
          {exercises.map((e) => <option key={e.id} value={e.id}>{e.day.slice(0, 3)} · {e.name}</option>)}
        </select>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {metrics.map(([k, l], i) => (
            <button key={k} onClick={() => setMetric(i)} aria-pressed={metric === i}
              className={`h-11 rounded-xl font-bold ${metric === i ? 'bg-zinc-100 text-black' : 'bg-card2 text-zinc-300'}`}>{l}</button>
          ))}
        </div>
        {series.length ? (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid stroke="#2c2c33" vertical={false} />
                <XAxis dataKey="name" {...axis} tickLine={false} />
                <YAxis {...axis} tickLine={false} axisLine={false} width={42} domain={['auto', 'auto']} />
                <Tooltip {...tip} formatter={(v) => [`${fmtKg(v)} ${cur[2]}`, cur[1]]} />
                <Line type="monotone" dataKey={cur[0]} stroke="#e4e4e7" strokeWidth={3} dot={{ r: 4, fill: '#e4e4e7' }} activeDot={{ r: 6, fill: '#22c55e' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="py-10 text-center text-sm text-zinc-400">Aún no hay sesiones registradas de este ejercicio.</p>}
      </section>
      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">Kilos levantados por semana</h2>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly}>
              <CartesianGrid stroke="#2c2c33" vertical={false} />
              <XAxis dataKey="name" {...axis} tickLine={false} />
              <YAxis {...axis} tickLine={false} axisLine={false} width={42} />
              <Tooltip {...tip} formatter={(v) => [`${v.toLocaleString('es-ES')} kg`, 'Levantado']} />
              <Bar dataKey="vol" radius={[6, 6, 0, 0]}>{weekly.map((x, i) => <Cell key={x.name} fill={i === weekly.length - 1 ? '#22c55e' : '#71717a'} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      </>}
      {view === 'rec' && <><Records state={state} /><RankCard state={state} /></>}
      {view === 'body' && <BodyWeight state={state} setState={setState} />}
      {view === 'hist' && <><StreakCalendar state={state} /><History state={state} setState={setState} /></>}
    </div>
  )
}

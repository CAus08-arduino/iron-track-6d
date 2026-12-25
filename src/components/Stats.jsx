import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Dumbbell, Flame, Weight } from 'lucide-react'
import RankCard from './RankCard'
import BodyWeight from './BodyWeight'
import History from './History'
import Records from './Records'
import StreakCalendar from './StreakCalendar'
import { dkey, fmtDate, fmtKg, isWork, num, parseTarget, sessionVolume, weekInfo, weekStart } from '../utils'

const axis = { stroke: '#71717a', fontSize: 11 }
const tip = { contentStyle: { background: '#18181b', border: '1px solid #2c2c33', borderRadius: 12, color: '#fafafa' }, cursor: { fill: '#ffffff10' } }

function Tile({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <Icon size={20} className={color} />
      <div className="mt-2 text-3xl font-black tabular-nums">{value}</div>
      <div className="text-xs uppercase tracking-wider text-zinc-400">{label}</div>
      {sub && <div className="mt-1 text-xs text-zinc-500">{sub}</div>}
    </div>
  )
}

export default function Stats({ state, setState }) {
  const { sessions, routine, settings } = state
  const exercises = useMemo(() => routine.flatMap((d) => d.exercises.map((e) => ({ ...e, day: d.weekday }))), [routine])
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
  const streak = weekInfo(sessions, routine, settings.weekMin).streak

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
  const totalVol = sessions.reduce((a, s) => a + sessionVolume(s), 0)

  return (
    <div className="space-y-4">
      <h1 className="pt-3 text-2xl font-black safe-t">Progreso</h1>
      <RankCard state={state} />
      <Records state={state} />
      <StreakCalendar state={state} />
      <div className="grid grid-cols-2 gap-3">
        <Tile icon={Flame} color="text-fire" label="Racha semanal" value={streak}
          sub={`${byWeek[thisWeek]?.count || 0}/${settings.weekMin} sesiones esta semana`} />
        <Tile icon={Dumbbell} color="text-neon" label="Sesiones totales" value={sessions.length} />
        <Tile icon={Weight} color="text-neon" label="Volumen esta semana" value={`${Math.round(byWeek[thisWeek]?.vol || 0).toLocaleString('es-ES')}`} sub="kg levantados" />
        <Tile icon={Weight} color="text-fire" label="Volumen total" value={`${Math.round(totalVol / 1000 * 10) / 10}t`} sub="toneladas" />
      </div>

      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">Volumen semanal (kg)</h2>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly}>
              <CartesianGrid stroke="#2c2c33" vertical={false} />
              <XAxis dataKey="name" {...axis} tickLine={false} />
              <YAxis {...axis} tickLine={false} axisLine={false} width={42} />
              <Tooltip {...tip} formatter={(v) => [`${v.toLocaleString('es-ES')} kg`, 'Volumen']} />
              <Bar dataKey="vol" fill="#22c55e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4">
        <h2 className="mb-3 font-bold">Evolución por ejercicio</h2>
        <select value={selId} onChange={(e) => setExId(e.target.value)}
          className="mb-3 h-12 w-full rounded-xl border border-line bg-bg px-3">
          {exercises.map((e) => <option key={e.id} value={e.id}>{e.day.slice(0, 3)} · {e.name}</option>)}
        </select>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {metrics.map(([k, l], i) => (
            <button key={k} onClick={() => setMetric(i)} aria-pressed={metric === i}
              className={`h-11 rounded-xl font-bold ${metric === i ? 'bg-fire text-black' : 'bg-card2 text-zinc-300'}`}>{l}</button>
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
                <Line type="monotone" dataKey={cur[0]} stroke="#f97316" strokeWidth={3} dot={{ r: 4, fill: '#f97316' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="py-10 text-center text-sm text-zinc-500">Aún no hay sesiones registradas de este ejercicio.</p>}
      </section>
      <BodyWeight state={state} setState={setState} />
      <History state={state} setState={setState} />
    </div>
  )
}

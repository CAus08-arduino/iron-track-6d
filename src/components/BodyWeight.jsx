import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Scale, Trash2 } from 'lucide-react'
import { Button, Card } from '../ui'
import { askConfirm } from '../dialog'
import { dkey, fmtDate, fmtKg, num, uid } from '../utils'

const axis = { stroke: '#71717a', fontSize: 11 }

export default function BodyWeight({ state, setState }) {
  const body = state.body || []
  const [kg, setKg] = useState('')
  const [waist, setWaist] = useState('')
  const sorted = useMemo(() => [...body].sort((a, b) => a.date.localeCompare(b.date)), [body])
  const data = sorted.slice(-60).map((b) => ({ name: fmtDate(b.date + 'T12:00:00'), kg: b.kg }))
  const last = sorted[sorted.length - 1]
  const month = sorted.filter((b) => b.date >= dkey(new Date(Date.now() - 30 * 86400000)))
  const delta = month.length > 1 ? last.kg - month[0].kg : null

  const add = () => {
    if (num(kg) <= 0) return
    const today = dkey(new Date())
    const entry = { id: uid(), date: today, kg: num(kg), ...(num(waist) > 0 ? { waist: num(waist) } : {}) }
    setState((s) => ({ ...s, body: [...(s.body || []).filter((b) => b.date !== today), entry] }))
    setKg(''); setWaist('')
  }

  return (
    <Card className="p-4">
      <h2 className="mb-3 flex items-center gap-2 font-bold"><Scale size={18} className="text-fire" /> Peso corporal</h2>
      <div className="flex gap-2">
        <input type="number" inputMode="decimal" step="0.1" value={kg} placeholder="Peso (kg)" onChange={(e) => setKg(e.target.value)}
          className="h-14 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-center text-xl font-black outline-none focus:border-neon" />
        <input type="number" inputMode="decimal" step="0.5" value={waist} placeholder="Cintura cm" onChange={(e) => setWaist(e.target.value)}
          className="h-14 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-center text-xl font-black outline-none focus:border-neon" />
      </div>
      <Button className="mt-2 h-12 w-full" disabled={num(kg) <= 0} onClick={add}>Guardar hoy</Button>

      {last && (
        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-bg py-2.5"><div className="text-2xl font-black tabular-nums">{fmtKg(last.kg)} <span className="text-sm text-zinc-400">kg</span></div><div className="text-[10px] uppercase tracking-wider text-zinc-400">Último registro</div></div>
          <div className="rounded-xl bg-bg py-2.5"><div className={`text-2xl font-black tabular-nums ${delta === null ? '' : delta <= 0 ? 'text-neon' : 'text-fire'}`}>{delta === null ? '—' : `${delta > 0 ? '+' : ''}${fmtKg(Math.round(delta * 10) / 10)}`}</div><div className="text-[10px] uppercase tracking-wider text-zinc-400">Últimos 30 días (kg)</div></div>
        </div>
      )}

      {data.length > 1 && (
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#2c2c33" vertical={false} />
              <XAxis dataKey="name" {...axis} tickLine={false} />
              <YAxis {...axis} tickLine={false} axisLine={false} width={36} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #2c2c33', borderRadius: 12, color: '#fafafa' }} formatter={(v) => [`${v} kg`, 'Peso']} />
              <Line type="monotone" dataKey="kg" stroke="#22c55e" strokeWidth={3} dot={{ r: 3, fill: '#22c55e' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {sorted.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {[...sorted].reverse().slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center gap-3 rounded-lg bg-bg px-3 py-2 text-sm">
              <span className="flex-1 text-zinc-400">{fmtDate(b.date + 'T12:00:00')}</span>
              <span className="font-bold">{fmtKg(b.kg)} kg</span>
              {b.waist && <span className="text-zinc-400">{fmtKg(b.waist)} cm</span>}
              <button aria-label="Eliminar" onClick={async () => { if (await askConfirm('¿Eliminar este registro?', { confirmText: 'Eliminar', danger: true })) setState((s) => ({ ...s, body: s.body.filter((x) => x.id !== b.id) })) }}
                className="grid h-8 w-8 place-items-center rounded-md text-zinc-500"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

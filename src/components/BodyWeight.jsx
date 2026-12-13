import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Ruler, Trash2 } from 'lucide-react'
import { Button, Card, cn } from '../ui'
import { askConfirm } from '../dialog'
import { dkey, fmtDate, fmtKg, num, uid } from '../utils'

const axis = { stroke: '#71717a', fontSize: 11 }
const FIELDS = [
  ['kg', 'Peso', 'kg', '#22c55e'],
  ['arm', 'Brazo', 'cm', '#f97316'],
  ['waist', 'Cintura', 'cm', '#facc15'],
  ['chest', 'Espalda/Pecho', 'cm', '#38bdf8'],
]

export default function BodyWeight({ state, setState }) {
  const body = state.body || []
  const [vals, setVals] = useState({ kg: '', arm: '', waist: '', chest: '' })
  const [metric, setMetric] = useState('kg')
  const sorted = useMemo(() => [...body].sort((a, b) => a.date.localeCompare(b.date)), [body])
  const [, label, unit, color] = FIELDS.find((f) => f[0] === metric)
  const points = sorted.filter((b) => num(b[metric]) > 0)
  const data = points.slice(-60).map((b) => ({ name: fmtDate(b.date + 'T12:00:00'), v: num(b[metric]) }))
  const last = sorted[sorted.length - 1]
  const delta = points.length > 1 ? num(points[points.length - 1][metric]) - num(points[0][metric]) : null
  const days = last ? Math.floor((Date.now() - new Date(last.date + 'T12:00:00').getTime()) / 86400000) : null
  const any = FIELDS.some(([k]) => num(vals[k]) > 0)

  const add = () => {
    if (!any) return
    const today = dkey(new Date())
    setState((s) => {
      const old = (s.body || []).find((b) => b.date === today)
      const entry = { id: old?.id || uid(), date: today, ...(old || {}) }
      for (const [k] of FIELDS) if (num(vals[k]) > 0) entry[k] = num(vals[k])
      return { ...s, body: [...(s.body || []).filter((b) => b.date !== today), entry] }
    })
    setVals({ kg: '', arm: '', waist: '', chest: '' })
  }

  return (
    <Card className="p-4">
      <h2 className="mb-1 flex items-center gap-2 font-bold"><Ruler size={18} className="text-fire" /> Medidas corporales</h2>
      <p className="mb-3 text-xs text-zinc-400">
        {days === null ? 'Mídete cada semana o cada quincena para ver tu tendencia.' : days >= 14 ? `Última medida hace ${days} días: toca medirte.` : `Última medida hace ${days === 0 ? 'hoy' : `${days} d`}. Próxima: en 1-2 semanas.`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {FIELDS.map(([k, l, u]) => (
          <label key={k} className="block">
            <span className="block text-center text-[10px] uppercase tracking-wider text-zinc-500">{l} ({u})</span>
            <input type="number" inputMode="decimal" step="0.1" value={vals[k]} placeholder={last && last[k] ? String(last[k]) : '0'}
              onChange={(e) => setVals((v) => ({ ...v, [k]: e.target.value }))}
              className="h-14 w-full rounded-xl border border-line bg-bg px-3 text-center text-xl font-black outline-none focus:border-neon placeholder:font-semibold placeholder:text-zinc-600" />
          </label>
        ))}
      </div>
      <Button className="mt-2 h-12 w-full" disabled={!any} onClick={add}>Guardar medidas de hoy</Button>

      <div className="mt-4 grid grid-cols-4 gap-1.5">
        {FIELDS.map(([k, l, , c]) => (
          <button key={k} onClick={() => setMetric(k)} className={cn('h-10 rounded-lg px-1 text-[11px] font-bold leading-tight', metric === k ? 'text-black' : 'bg-card2 text-zinc-300')}
            style={metric === k ? { background: c } : undefined}>{k === 'chest' ? 'Esp/Pecho' : l}</button>
        ))}
      </div>

      {points.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-bg py-2.5"><div className="text-2xl font-black tabular-nums">{fmtKg(num(points[points.length - 1][metric]))} <span className="text-sm text-zinc-400">{unit}</span></div><div className="text-[10px] uppercase tracking-wider text-zinc-400">{label} actual</div></div>
          <div className="rounded-xl bg-bg py-2.5"><div className="text-2xl font-black tabular-nums">{delta === null ? '—' : `${delta > 0 ? '+' : ''}${fmtKg(Math.round(delta * 10) / 10)}`}</div><div className="text-[10px] uppercase tracking-wider text-zinc-400">Cambio total ({unit})</div></div>
        </div>
      )}

      {data.length > 1 ? (
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#2c2c33" vertical={false} />
              <XAxis dataKey="name" {...axis} tickLine={false} />
              <YAxis {...axis} tickLine={false} axisLine={false} width={36} domain={['dataMin - 1', 'dataMax + 1']} />
              <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #2c2c33', borderRadius: 12, color: '#fafafa' }} formatter={(v) => [`${v} ${unit}`, label]} />
              <Line type="monotone" dataKey="v" stroke={color} strokeWidth={3} dot={{ r: 3, fill: color }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : <p className="mt-4 text-center text-xs text-zinc-500">Guarda al menos 2 medidas de «{label}» para ver la gráfica.</p>}

      {sorted.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {[...sorted].reverse().slice(0, 4).map((b) => (
            <li key={b.id} className="flex items-center gap-2 rounded-lg bg-bg px-3 py-2 text-xs">
              <span className="w-14 shrink-0 text-zinc-400">{fmtDate(b.date + 'T12:00:00')}</span>
              <span className="flex-1 text-zinc-300">
                {[b.kg && `${fmtKg(b.kg)} kg`, b.arm && `B ${fmtKg(b.arm)}`, b.waist && `C ${fmtKg(b.waist)}`, b.chest && `E/P ${fmtKg(b.chest)}`].filter(Boolean).join(' · ')}
              </span>
              <button aria-label="Eliminar" onClick={async () => { if (await askConfirm('¿Eliminar este registro?', { confirmText: 'Eliminar', danger: true })) setState((s) => ({ ...s, body: s.body.filter((x) => x.id !== b.id) })) }}
                className="grid h-8 w-8 place-items-center rounded-md text-zinc-500"><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

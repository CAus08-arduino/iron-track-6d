import { Trophy } from 'lucide-react'
import { Card } from '../ui'
import { bestRecords, fmtDate, fmtKg, isWork } from '../utils'

export default function Records({ state }) {
  const { sessions, routine } = state
  const names = Object.fromEntries(routine.flatMap((d) => d.exercises).map((e) => [e.id, e.name]))
  const best = bestRecords(sessions)
  const list = Object.entries(best).filter(([, r]) => r.kg > 0 || r.reps > 0).sort((a, b) => b[1].date.localeCompare(a[1].date))
  const prCount = sessions.reduce((a, s) => a + Object.values(s.entries).flat().filter((x) => isWork(x) && x.pr).length, 0)

  return (
    <Card className="p-4">
      <h2 className="mb-1 flex items-center gap-2 font-bold"><Trophy size={18} className="text-yellow-400" /> Mis Récords</h2>
      <p className="mb-3 text-xs text-zinc-400">{prCount} {prCount === 1 ? 'récord personal batido' : 'récords personales batidos'} en total</p>
      {list.length ? (
        <ul className="space-y-2">
          {list.map(([id, r]) => (
            <li key={id} className="flex items-center gap-3 rounded-xl bg-bg px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{names[id] || 'Ejercicio eliminado'}</div>
                <div className="text-xs text-zinc-500">{fmtDate(r.date)}</div>
              </div>
              <div className="text-right font-black tabular-nums text-yellow-400">{fmtKg(r.kg)} kg <span className="text-sm text-zinc-300">× {r.reps}</span></div>
            </li>
          ))}
        </ul>
      ) : <p className="py-6 text-center text-sm text-zinc-500">Tus mejores marcas aparecerán aquí cuando guardes sesiones.</p>}
    </Card>
  )
}

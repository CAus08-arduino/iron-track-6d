import { useState } from 'react'
import { History as HistoryIcon, Trash2, X } from 'lucide-react'
import { Badge, Button, Card, Sheet, cn } from '../ui'
import { askConfirm } from '../dialog'
import { dkey, fmtKg, isWork, parseTarget, sessionVolume } from '../utils'

const dayLabel = (iso) => new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })

function SessionEditor({ session, routine, onSave, onDelete, onClose }) {
  const [s, setS] = useState(() => structuredClone(session))
  const exs = Object.fromEntries(routine.flatMap((d) => d.exercises).map((e) => [e.id, e]))
  const day = routine.find((d) => d.id === s.dayId)
  const patch = (exId, i, p) => setS((v) => ({ ...v, entries: { ...v.entries, [exId]: v.entries[exId].map((x, k) => (k === i ? { ...x, ...p } : x)) } }))
  const dateVal = dkey(new Date(s.date))

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-fire">Editar sesión</div>
          <h2 className="text-xl font-black">{day ? day.title : 'Sesión'}</h2>
        </div>
        <button onClick={onClose} aria-label="Cerrar" className="grid h-11 w-11 place-items-center rounded-xl bg-card2"><X /></button>
      </div>
      <label className="block text-xs uppercase text-zinc-400">Fecha
        <input type="date" value={dateVal} onChange={(e) => e.target.value && setS((v) => ({ ...v, date: new Date(e.target.value + 'T12:00:00').toISOString() }))}
          className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-base text-white outline-none focus:border-neon" />
      </label>
      <div className="mt-4 space-y-4">
        {Object.entries(s.entries).map(([exId, sets]) => (
          <div key={exId} className="rounded-xl bg-bg p-3">
            <div className="mb-2 text-sm font-bold">{exs[exId]?.name || 'Ejercicio eliminado'}</div>
            <div className="space-y-2">
              {sets.map((x, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-5 text-center text-xs font-black text-zinc-500">{i + 1}</span>
                  <input type="number" inputMode="decimal" value={x.kg} placeholder="kg" onChange={(e) => patch(exId, i, { kg: e.target.value })}
                    className="h-11 w-full min-w-0 rounded-lg border border-line bg-card text-center font-bold outline-none focus:border-neon" />
                  <input type="number" inputMode="numeric" value={x.reps} placeholder={{ time: 'seg', cycle: 'ciclos' }[parseTarget(exs[exId]?.reps).mode] || 'reps'} onChange={(e) => patch(exId, i, { reps: e.target.value })}
                    className="h-11 w-full min-w-0 rounded-lg border border-line bg-card text-center font-bold outline-none focus:border-neon" />
                  <button onClick={() => patch(exId, i, { done: !x.done })} aria-pressed={x.done}
                    className={cn('h-11 shrink-0 rounded-lg px-3 text-xs font-black', x.done ? 'bg-neon text-black' : 'bg-card2 text-zinc-400')}>{x.done ? 'Hecha' : 'No'}</button>
                </div>
              ))}
            </div>
            {sets.some((x) => x.tech === 'Calentamiento') && <div className="mt-2 text-[11px] text-yellow-400">Las series de calentamiento no suman volumen.</div>}
          </div>
        ))}
      </div>
      <div className="mt-5 flex gap-3">
        <button onClick={async () => { if (await askConfirm('¿Eliminar esta sesión del historial? No se puede deshacer.', { confirmText: 'Eliminar', danger: true })) onDelete() }}
          aria-label="Eliminar sesión" className="grid h-14 w-14 place-items-center rounded-xl bg-red-950 text-red-400 active:scale-95"><Trash2 /></button>
        <Button className="flex-1" onClick={() => onSave(s)}>Guardar cambios</Button>
      </div>
    </div>
  )
}

export default function History({ state, setState }) {
  const { sessions, routine } = state
  const [open, setOpen] = useState(null)
  const [all, setAll] = useState(false)
  const list = [...sessions].reverse()
  const shown = all ? list : list.slice(0, 6)

  return (
    <Card className="p-4">
      <h2 className="mb-3 flex items-center gap-2 font-bold"><HistoryIcon size={18} className="text-fire" /> Historial de sesiones</h2>
      {list.length ? (
        <>
          <ul className="space-y-2">
            {shown.map((s) => {
              const day = routine.find((d) => d.id === s.dayId)
              const sets = Object.values(s.entries).flat().filter(isWork).length
              return (
                <li key={s.id}>
                  <button onClick={() => setOpen(s.id)} className="flex w-full items-center gap-3 rounded-xl bg-bg p-3 text-left active:scale-[.99]">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{day?.title || 'Sesión'}</div>
                      <div className="text-xs capitalize text-zinc-500">{dayLabel(s.date)}</div>
                    </div>
                    <Badge className="bg-card2 text-zinc-300">{sets} series</Badge>
                    <Badge className="bg-neon/15 text-neon">{fmtKg(Math.round(sessionVolume(s)))} kg</Badge>
                  </button>
                </li>
              )
            })}
          </ul>
          {list.length > 6 && <button onClick={() => setAll((v) => !v)} className="mt-3 h-10 w-full text-sm font-bold text-zinc-400">{all ? 'Ver menos' : `Ver todo (${list.length})`}</button>}
        </>
      ) : <p className="py-4 text-center text-sm text-zinc-500">Aún no hay sesiones guardadas.</p>}

      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && sessions.find((s) => s.id === open) && (
          <SessionEditor key={open} session={sessions.find((s) => s.id === open)} routine={routine} onClose={() => setOpen(null)}
            onSave={(ns) => { setState((st) => ({ ...st, sessions: st.sessions.map((x) => (x.id === ns.id ? ns : x)).sort((a, b) => a.date.localeCompare(b.date)) })); setOpen(null) }}
            onDelete={() => { setState((st) => ({ ...st, sessions: st.sessions.filter((x) => x.id !== open) })); setOpen(null) }} />
        )}
      </Sheet>
    </Card>
  )
}

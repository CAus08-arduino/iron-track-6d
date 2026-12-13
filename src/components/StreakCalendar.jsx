import { useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { Card, cn } from '../ui'
import { dkey, weekInfo } from '../utils'

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function StreakCalendar({ state }) {
  const { sessions, routine, settings } = state
  const [off, setOff] = useState(0)
  const today = new Date()
  const first = new Date(today.getFullYear(), today.getMonth() + off, 1)
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7 // lunes primero
  const counts = useMemo(() => {
    const m = {}
    for (const s of sessions) { const k = dkey(new Date(s.date)); m[k] = (m[k] || 0) + 1 }
    return m
  }, [sessions])
  const streak = weekInfo(sessions, routine, settings.weekMin).streak
  const monthKey = (d) => `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const trained = Array.from({ length: days }, (_, i) => counts[monthKey(i + 1)]).filter(Boolean).length
  const todayKey = dkey(today)

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="flex flex-1 items-center gap-2 font-bold"><CalendarDays size={18} className="text-neon" /> Calendario de racha</h2>
        <div className="flex items-center gap-1.5 rounded-lg bg-fire/15 px-2.5 py-1 text-sm font-black text-fire"><Flame size={16} /> {streak} {streak === 1 ? 'semana' : 'semanas'}</div>
      </div>
      <div className="mb-2 flex items-center justify-between">
        <button aria-label="Mes anterior" onClick={() => setOff((o) => o - 1)} className="grid h-10 w-10 place-items-center rounded-lg bg-card2"><ChevronLeft size={20} /></button>
        <div className="font-bold">{MONTHS[first.getMonth()]} {first.getFullYear()}</div>
        <button aria-label="Mes siguiente" disabled={off >= 0} onClick={() => setOff((o) => o + 1)} className="grid h-10 w-10 place-items-center rounded-lg bg-card2 disabled:opacity-30"><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase text-zinc-500">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <div key={d}>{d}</div>)}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const k = monthKey(i + 1), c = counts[k] || 0
          return (
            <div key={k} title={c ? `${c} sesión(es)` : ''}
              className={cn('grid aspect-square place-items-center rounded-md text-[11px] font-bold',
                c ? (c > 1 ? 'bg-neon text-black shadow shadow-neon/40' : 'bg-neon/80 text-black') : 'bg-card2 text-zinc-500',
                k === todayKey && 'ring-2 ring-fire')}>
              {i + 1}
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-center text-xs text-zinc-400"><span className="font-bold text-neon">{trained}</span> {trained === 1 ? 'día entrenado' : 'días entrenados'} este mes</p>
    </Card>
  )
}

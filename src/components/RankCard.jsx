import { useState } from 'react'
import { motion } from 'framer-motion'
import { Award, ChevronDown, Flame, Lock, Medal, Trophy } from 'lucide-react'
import RankArt from './RankArt'
import { Badge, Card, cn } from '../ui'
import { RANKS, computeRank, fmtDate, rankRange, sessionVolume, totalSets, weekInfo } from '../utils'

function Bar({ pct }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-bg">
      <motion.div className="h-full rounded-full bg-neon" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
    </div>
  )
}

export default function RankCard({ state, compact = false }) {
  const { sessions, routine, settings, achievements = [] } = state
  const r = computeRank(sessions.length)
  const w = weekInfo(sessions, routine, settings.weekMin)
  const [showRanks, setShowRanks] = useState(false)
  const next = r.max ? '¡Rango máximo alcanzado!' : `${r.toNext} entrenamiento${r.toNext === 1 ? '' : 's'} para ${r.nextName}`

  if (compact) {
    return (
      <Card className="flex items-center gap-3 p-2.5">
        <RankArt level={r.level} size={56} className="shrink-0 rounded-xl ring-1 ring-neon/30" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-black leading-tight">{r.name}</span>
            <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-fire"><Flame size={13} /> {w.streak} sem</span>
          </div>
          <div className="my-1.5"><Bar pct={r.pct} /></div>
          <div className="flex justify-between gap-2 text-xs text-zinc-400">
            <span className="truncate">{r.max ? '¡Rango máximo!' : `Faltan ${r.toNext} para subir`}</span>
            <span className={cn('shrink-0', w.perfectNow && 'font-bold text-yellow-300')}>{w.thisDays.length}/{routine.length} esta semana</span>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-4">
        <div className="flex flex-col items-center">
          <RankArt level={r.level} size={320} className="h-auto w-full max-w-[320px] ring-1 ring-neon/30" />
          <div className="-mt-2 rounded-full bg-zinc-100 px-4 py-1 text-xs font-black text-black">Rango {r.level} de 7</div>
          <div className="mt-1 text-center text-2xl font-black">{r.name}</div>
        </div>
        <div className="mt-3"><Bar pct={r.pct} /></div>
        <div className="mt-1 flex justify-between gap-3 text-xs text-zinc-400"><span className="shrink-0">{r.workouts} entrenos</span><span className="text-right">{next}</span></div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[[totalSets(sessions), 'series hechas'], [Math.round(sessions.reduce((a, x) => a + sessionVolume(x), 0) / 100) / 10, 'toneladas'], [w.perfectWeeks, 'semanas completas']].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-bg py-2.5"><div className="text-2xl font-black tabular-nums">{v}</div><div className="text-xs text-zinc-400">{l}</div></div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <button onClick={() => setShowRanks((v) => !v)} aria-expanded={showRanks} className="-my-2 flex h-12 w-full items-center gap-2 text-left font-bold">
          <Trophy size={18} className="text-zinc-400" /><span className="flex-1">Los {RANKS.length} rangos</span>
          <ChevronDown size={20} className={cn('text-zinc-400 transition-transform', showRanks && 'rotate-180')} />
        </button>
        {showRanks && <div className="mt-3 space-y-2">
          {RANKS.map((x, i) => {
            const got = i < r.level
            return (
              <div key={x.name} className={cn('flex items-center gap-3 rounded-xl p-2.5', i === r.index ? 'bg-card2 ring-1 ring-zinc-500' : 'bg-bg')}>
                <div className="relative shrink-0">
                  <RankArt level={i + 1} variant="badge" size={44} locked={!got} className="h-11 w-11 rounded-lg" />
                  {!got && <Lock size={15} className="absolute inset-0 m-auto text-zinc-400" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={cn('truncate font-bold', !got && 'text-zinc-400')}>{x.name}</div>
                  <div className="text-xs text-zinc-400">{rankRange(i)} entrenamientos</div>
                </div>
              </div>
            )
          })}
        </div>}
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Award size={18} className="text-zinc-400" /> Logros</h2>
        {achievements.length ? (
          <ul className="space-y-2">
            {[...achievements].reverse().map((a, i) => (
              <li key={a.id || i} className="flex items-center gap-3 rounded-xl bg-bg p-3">
                {a.type === 'rank' ? <Trophy className="text-yellow-400" size={22} /> : <Medal className="text-neon" size={22} />}
                <div className="flex-1">
                  <div className="text-sm font-bold">{a.type === 'rank' ? `Rango desbloqueado: ${a.name}` : `Semana completa: ${a.days || 6} de ${a.days || 6} días`}</div>
                  <div className="text-xs text-zinc-400">{fmtDate(a.date)}</div>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="py-4 text-center text-sm text-zinc-400">Aún no has desbloqueado logros. Tu primer rango llega con 6 entrenamientos.</p>}
      </Card>
    </div>
  )
}

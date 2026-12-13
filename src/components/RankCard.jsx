import { motion } from 'framer-motion'
import { Award, Flame, Lock, Medal, Trophy } from 'lucide-react'
import RankArt from './RankArt'
import { Badge, Card, cn } from '../ui'
import { RANKS, computeRank, countPRs, fmtDate, rankRange, totalSets, weekInfo } from '../utils'

function Bar({ pct }) {
  return (
    <div className="h-3 overflow-hidden rounded-full bg-bg">
      <motion.div className="h-full rounded-full bg-gradient-to-r from-neon to-lime-300" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
    </div>
  )
}

function WeekDots({ routine, days }) {
  return (
    <div className="flex gap-1.5">
      {routine.map((d, i) => (
        <div key={d.id} title={d.weekday}
          className={cn('grid h-8 flex-1 place-items-center rounded-lg text-xs font-black', days.includes(d.id) ? 'bg-neon text-black' : 'bg-bg text-zinc-500')}>D{i + 1}</div>
      ))}
    </div>
  )
}

const WeekBadge = ({ perfect }) =>
  perfect ? (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring' }}>
      <Badge className="bg-yellow-400/15 text-yellow-300 ring-1 ring-yellow-400/50"><Medal size={14} /> Semana completa 6/6</Badge>
    </motion.div>
  ) : null

export default function RankCard({ state, compact = false }) {
  const { sessions, routine, settings, achievements = [] } = state
  const r = computeRank(sessions.length)
  const w = weekInfo(sessions, routine, settings.weekMin)
  const next = r.max ? '¡Rango máximo alcanzado!' : `${r.toNext} entrenamiento${r.toNext === 1 ? '' : 's'} para ${r.nextName}`

  if (compact) {
    return (
      <Card className="mb-4 p-3">
        <div className="flex items-center gap-3">
          <RankArt level={r.level} size={72} className="shrink-0 rounded-xl ring-1 ring-neon/30" />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-black leading-tight">{r.name}</span>
              <span className="shrink-0 text-xs font-bold text-neon">Rango {r.level}/7</span>
            </div>
            <div className="my-1.5"><Bar pct={r.pct} /></div>
            <div className="text-xs text-zinc-400">{r.workouts} entrenos · {next}</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Badge className="bg-fire/15 text-fire"><Flame size={14} /> Racha {w.streak} sem</Badge>
          <WeekBadge perfect={w.perfectNow} />
          {!w.perfectNow && <span className="text-xs text-zinc-500">{w.thisDays.length}/{routine.length} días esta semana</span>}
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-4">
        <div className="flex flex-col items-center">
          <RankArt level={r.level} size={320} className="h-auto w-full max-w-[320px] ring-1 ring-neon/30 shadow-lg shadow-neon/10" />
          <div className="-mt-2 rounded-full bg-neon px-4 py-1 text-xs font-black uppercase tracking-wider text-black">Rango {r.level} de 7</div>
          <div className="mt-1 text-center text-2xl font-black">{r.name}</div>
        </div>
        <div className="mt-3"><Bar pct={r.pct} /></div>
        <div className="mt-1 flex justify-between text-xs text-zinc-400"><span>{r.workouts} entrenamientos</span><span>{next}</span></div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[[totalSets(sessions), 'Series totales'], [countPRs(sessions), 'Récords PR'], [w.perfectWeeks, 'Semanas 6/6']].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-bg py-2.5"><div className="text-2xl font-black tabular-nums">{v}</div><div className="text-[10px] uppercase tracking-wider text-zinc-400">{l}</div></div>
          ))}
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold">Esta semana</span>
            <Badge className="bg-fire/15 text-fire"><Flame size={14} /> Racha {w.streak} sem</Badge>
          </div>
          <WeekDots routine={routine} days={w.thisDays} />
          <div className="mt-2"><WeekBadge perfect={w.perfectNow} /></div>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Trophy size={18} className="text-fire" /> Rangos</h2>
        <div className="space-y-2">
          {RANKS.map((x, i) => {
            const got = i < r.level
            return (
              <div key={x.name} className={cn('flex items-center gap-3 rounded-xl p-2.5', i === r.index ? 'bg-neon/15 ring-1 ring-neon/50' : 'bg-bg')}>
                <div className="relative shrink-0">
                  <RankArt level={i + 1} variant="badge" size={44} locked={!got} className="h-11 w-11 rounded-lg" />
                  {!got && <Lock size={15} className="absolute inset-0 m-auto text-zinc-400" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className={cn('truncate font-bold', !got && 'text-zinc-500')}>{x.name}</div>
                  <div className="text-xs text-zinc-500">{rankRange(i)} entrenamientos</div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 flex items-center gap-2 font-bold"><Award size={18} className="text-fire" /> Logros</h2>
        {achievements.length ? (
          <ul className="space-y-2">
            {[...achievements].reverse().map((a, i) => (
              <li key={a.id || i} className="flex items-center gap-3 rounded-xl bg-bg p-3">
                {a.type === 'rank' ? <Trophy className="text-yellow-400" size={22} /> : <Medal className="text-neon" size={22} />}
                <div className="flex-1">
                  <div className="text-sm font-bold">{a.type === 'rank' ? `Rango desbloqueado: ${a.name}` : 'Semana completa: 6 de 6 días'}</div>
                  <div className="text-xs text-zinc-500">{fmtDate(a.date)}</div>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="py-4 text-center text-sm text-zinc-500">Aún no has desbloqueado logros. Tu primer rango llega con 6 entrenamientos.</p>}
      </Card>
    </div>
  )
}

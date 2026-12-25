import { useEffect, useState } from 'react'
import { ChevronDown, Dumbbell } from 'lucide-react'
import AskWeight from './AskWeight'
import Plate, { SetBar } from './Plate'
import { useBack } from '../back'
import { cn } from '../ui'
import { bump, fmtKg, fmtMark, heatAt, missingWeight, needsWeight, num, parseTarget, setDefaults } from '../utils'

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const isWarm = (s) => s.tech === 'Calentamiento'
const nameOf = (sets, i) => (isWarm(sets[i]) ? 'Calentamiento' : `Serie ${sets.slice(0, i + 1).filter((s) => !isWarm(s)).length}`)
const step = 'grid h-16 w-13 shrink-0 place-items-center rounded-xl bg-card2 text-3xl font-extrabold leading-none active:bg-go active:text-black'

const Step = ({ d, label, onClick }) => <button onClick={onClick} aria-label={`${d < 0 ? 'Restar' : 'Sumar'} ${label}`} className={step}>{d < 0 ? '−' : '+'}</button>

/**
 * Pantalla completa de la serie. El disco se calienta mientras aguantas y se enfría en el descanso.
 * live: serie en curso · timer: descanso · next: { ex, i } serie que toca · last: { ex, i, heat } última hecha
 */
export default function Forge({ dayTitle, doneSets, totalSets, live, timer, last, next, setsOf, lastSets, onStart, onMark, onFinish, onCancel, onChange, onSkip, onMore, onBar, onClose }) {
  useBack(true, onClose)
  const [now, setNow] = useState(Date.now())
  const [ask, setAsk] = useState(false)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t) }, [])
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = '' } }, [])
  useEffect(() => { setAsk(false) }, [next?.ex.id, next?.i])

  const left = timer ? Math.max(0, timer.end - now) : 0
  const phase = live ? live.phase : left > 0 ? 'rest' : 'idle'
  const cur = live || next
  if (!cur) return null
  const { ex, i } = cur
  const sets = setsOf(ex), s = sets[i]
  const d = setDefaults(ex, sets, i, lastSets(ex.id))
  const { mode } = parseTarget(ex.reps)
  const kg = s.kg !== '' ? s.kg : d.kg, reps = s.reps !== '' ? s.reps : d.reps
  const work = sets.filter((x) => !isWarm(x)).length
  const run = live?.t0 ? Math.max(0, (now - live.t0) / 1000) : 0
  const heat = phase === 'run' ? heatAt(run, live.target) : phase === 'rest' ? (last?.heat ?? 0) * (left / timer.total) : 0
  // Qué se ajusta en el centro del disco: segundos, kilos o, sin carga, las reps
  const field = mode === 'time' ? { k: 'reps', by: 5, unit: 'segundos' } : needsWeight(ex) || num(kg) ? { k: 'kg', by: 2.5, unit: 'kg' } : { k: 'reps', by: 1, unit: 'reps' }
  const value = field.k === 'kg' ? kg : reps
  const set = (k, by, base) => { onChange(ex, i, { [k]: bump(s[k], base, by) }); if (k === 'kg') setAsk(false) }
  const go = (fn) => (missingWeight(ex, s, d) ? setAsk(true) : fn(ex, i))
  const lastSet = phase === 'rest' && last && setsOf(last.ex)[last.i]
  const lastMode = last && parseTarget(last.ex.reps).mode
  const plateText = mode === 'time' ? `${phase === 'idle' ? num(reps) : live?.target || num(reps)} SEG` : num(kg) ? `${fmtKg(num(kg))} KG` : 'SANGRE Y ACERO'
  const big = 'cast text-[clamp(2.6rem,15vw,3.9rem)] leading-none tabular-nums'

  return (
    <div role="dialog" aria-modal="true" aria-label="Serie en pantalla completa" data-noswipe className="fixed inset-0 z-[45] overflow-y-auto bg-bg">
      <div className="safe-t safe-b mx-auto flex min-h-full max-w-md flex-col px-4">
        <div className="flex items-center gap-2 pt-2">
          <button onClick={onClose} aria-label="Ver la lista de ejercicios" className="-ml-2 grid h-12 w-12 place-items-center rounded-xl active:bg-card2"><ChevronDown size={28} /></button>
          <span className="min-w-0 flex-1 truncate font-bold">{dayTitle}</span>
          <span className="shrink-0 text-sm tabular-nums text-zinc-400">{doneSets} de {totalSets} series</span>
        </div>
        <h2 className={cn('cast mt-2 line-clamp-3 leading-[1.05]', ex.name.length > 34 ? 'text-xl' : ex.name.length > 22 ? 'text-[1.6rem]' : 'text-[clamp(1.6rem,8vw,2.1rem)]')}>{ex.name}</h2>
        <p className="mt-1.5 text-zinc-300">{phase === 'rest' && 'Sigue: '}{nameOf(sets, i)}{!isWarm(s) && ` de ${Math.max(work, ex.sets)}`}, objetivo {ex.reps}</p>
        <SetBar total={Math.max(work, ex.sets)} done={sets.filter((x) => x.done && !isWarm(x)).length} className="mt-2 max-h-16" />

        <div className="my-3 grid grid-cols-[3.25rem_minmax(0,1fr)_3.25rem] items-center gap-1">
          {phase === 'idle' ? <Step d={-1} label={field.unit} onClick={() => set(field.k, -field.by, value)} /> : <span />}
          <Plate text={plateText} heat={heat} className="max-w-[min(17.5rem,36svh)] justify-self-center">
            {phase === 'count' ? <span key={live.n} className="pop cast text-7xl leading-none text-fire" aria-live="assertive">{live.n}</span>
              : phase === 'idle' ? (
                <>
                  <input type="number" inputMode="decimal" min="0" step="any" aria-label={field.unit} value={s[field.k]} placeholder={num(value) ? String(value) : '—'}
                    onFocus={(e) => e.target.select()} onChange={(e) => onChange(ex, i, { [field.k]: e.target.value })}
                    className={cn(big, 'w-[2.6em] justify-self-center bg-transparent text-center outline-none placeholder:text-zinc-300')} style={{ fontStretch: String(value).length > 3 ? '75%' : undefined }} />
                  <span className="text-sm font-bold text-zinc-400">{field.unit}</span>
                </>
              ) : (
                <>
                  <span className={big} style={{ fontStretch: '80%' }}>{clock(phase === 'rest' ? Math.ceil(left / 1000) : live.target ? Math.max(0, Math.ceil(live.target - run)) : Math.floor(run))}</span>
                  <span className="text-sm font-bold text-zinc-300">{phase === 'rest' ? 'descanso' : live.target ? 'aguanta' : 'bajo tensión'}</span>
                </>
              )}
          </Plate>
          {phase === 'idle' ? <Step d={1} label={field.unit} onClick={() => set(field.k, field.by, value)} /> : <span />}
        </div>

        <div className="min-h-16">
          {phase === 'idle' && field.k === 'kg' && mode !== 'cycle' && (
            <div className="flex items-center justify-center gap-3">
              <Step d={-1} label="reps" onClick={() => set('reps', -1, reps)} />
              <output className="cast min-w-30 text-center text-2xl tabular-nums">{num(reps) || '—'} reps</output>
              <Step d={1} label="reps" onClick={() => set('reps', 1, reps)} />
            </div>
          )}
          {(phase === 'run' || phase === 'count') && <p className="text-center text-lg text-zinc-300">Objetivo: <b className="text-white">{live.target ? `${live.target} segundos` : `${num(kg) ? `${fmtKg(num(kg))} kg × ` : ''}${ex.reps}`}</b></p>}
          {phase === 'rest' && lastSet?.done && lastMode !== 'cycle' && (
            <>
              <p className="mb-1.5 text-center text-sm text-zinc-300">{nameOf(setsOf(last.ex), last.i)} hecha. {lastSet.pr && <b className="text-gold">¡Nuevo récord! </b>}¿{lastMode === 'time' ? 'Cuánto aguantaste' : 'Cuántas hiciste'}?</p>
              <div className="flex items-center justify-center gap-3">
                <Step d={-1} label="a la serie hecha" onClick={() => onChange(last.ex, last.i, { reps: bump(lastSet.reps, 0, lastMode === 'time' ? -5 : -1) })} />
                <output className="cast min-w-30 text-center text-2xl tabular-nums">{fmtMark(0, lastSet.reps, lastMode)}</output>
                <Step d={1} label="a la serie hecha" onClick={() => onChange(last.ex, last.i, { reps: bump(lastSet.reps, 0, lastMode === 'time' ? 5 : 1) })} />
              </div>
            </>
          )}
          {ask && <AskWeight onBar={() => { setAsk(false); onBar(ex, i) }} onNone={() => { setAsk(false); onChange(ex, i, { kg: '0' }) }} />}
        </div>

        <div className="mt-auto pb-3 pt-4">
          {phase === 'idle' && (
            <>
              <button onClick={() => go(onStart)} className="cast min-h-19 w-full rounded-2xl bg-go text-2xl text-black active:scale-[.98]">INICIAR</button>
              <div className="mt-1 flex">
                <button onClick={() => go(onMark)} className="h-12 flex-1 text-sm font-bold text-zinc-300">Ya la hice</button>
                {field.k === 'kg' && <button onClick={() => onBar(ex, i)} className="flex h-12 flex-1 items-center justify-center gap-2 text-sm font-bold text-zinc-300"><Dumbbell size={17} /> Armar barra</button>}
              </div>
            </>
          )}
          {phase === 'run' && <button onClick={onFinish} className="cast min-h-19 w-full rounded-2xl bg-fire text-[clamp(1.15rem,6vw,1.5rem)] text-black active:scale-[.98]">TERMINAR SERIE</button>}
          {(phase === 'run' || phase === 'count') && <button onClick={onCancel} className="mt-1 h-12 w-full text-sm font-bold text-zinc-300">{phase === 'run' ? 'Cancelar sin guardar' : 'Cancelar'}</button>}
          {phase === 'rest' && (
            <div className="flex gap-2">
              <button onClick={onMore} className="h-16 w-24 shrink-0 rounded-2xl bg-card2 font-bold active:scale-95">+15 s</button>
              <button onClick={onSkip} className="cast h-16 flex-1 rounded-2xl bg-card2 text-lg active:scale-[.98]">Saltar</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

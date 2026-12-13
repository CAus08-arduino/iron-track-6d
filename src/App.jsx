import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, DatabaseBackup, Dumbbell, PersonStanding, Settings as Cog } from 'lucide-react'
import { useStore } from './store'
import DayView from './components/DayView'
import MusclesTab from './components/MusclesTab'
import Settings from './components/Settings'
import RestTimer from './components/RestTimer'
import { configure } from './coach'
import Celebration from './components/Celebration'
import Toast from './components/Toast'
import { DialogHost } from './dialog'
import { unlockAudio } from './utils'
import { cn } from './ui'

// Las gráficas (recharts) solo se descargan al abrir Progreso
const Stats = lazy(() => import('./components/Stats'))

const tabs = [
  { id: 'train', label: 'Entrenar', icon: Dumbbell },
  { id: 'muscles', label: 'Músculos', icon: PersonStanding },
  { id: 'stats', label: 'Progreso', icon: BarChart3 },
  { id: 'settings', label: 'Ajustes', icon: Cog },
]

const DAY = 86400000

export default function App() {
  const [state, setState] = useStore()
  const [tab, setTab] = useState('train')
  const [timer, setTimer] = useState(null)
  const [mapDay, setMapDay] = useState(null)
  const [cel, setCel] = useState(null)
  const [toast, setToast] = useState(null)
  const todayIdx = (new Date().getDay() + 6) % 7 // lunes = 0
  const [dayId, setDayId] = useState(() => state.routine[Math.min(todayIdx, state.routine.length - 1)]?.id)
  const { settings } = state

  useEffect(() => { window.scrollTo(0, 0) }, [tab])

  // Pide al navegador que no borre los datos
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}) }, [])

  useEffect(() => { configure({ clips: settings.voiceClips !== false, name: settings.voiceName || '', rate: settings.voiceRate || 1, pitch: settings.voicePitch || 1 }) }, [settings.voiceClips, settings.voiceName, settings.voiceRate, settings.voicePitch])

  // Pantalla encendida mientras se entrena
  useEffect(() => {
    if (!settings.keepAwake || tab !== 'train' || !('wakeLock' in navigator)) return
    let lock
    const req = async () => { try { lock = await navigator.wakeLock.request('screen') } catch { /* denegado */ } }
    req()
    const vis = () => { if (document.visibilityState === 'visible') req() }
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.().catch(() => {}) }
  }, [tab, settings.keepAwake])

  const startTimer = useCallback((secs) => {
    unlockAudio()
    setTimer({ id: Date.now(), end: Date.now() + secs * 1000, total: secs * 1000 })
  }, [])

  const [update, setUpdate] = useState(false)
  useEffect(() => { const f = () => setUpdate(true); window.addEventListener('app-update', f); return () => window.removeEventListener('app-update', f) }, [])

  const needBackup = state.sessions.length > 0
    && (!settings.lastBackup || Date.now() - new Date(settings.lastBackup).getTime() > 7 * DAY)
    && (!settings.backupSnooze || Date.now() - new Date(settings.backupSnooze).getTime() > 3 * DAY)

  return (
    <div className="mx-auto min-h-full max-w-xl bg-bg">
      <main className="px-4 pb-[calc(9rem+env(safe-area-inset-bottom))]">
        {update && (
          <div className="safe-t pt-3">
            <div className="flex items-center gap-3 rounded-2xl border border-neon/40 bg-neon/10 p-3">
              <div className="min-w-0 flex-1 text-sm"><b className="text-neon">Nueva versión disponible</b><div className="text-zinc-400">Toca para actualizar (tus datos se conservan).</div></div>
              <button onClick={() => location.reload()} className="h-10 shrink-0 rounded-lg bg-neon px-3 text-sm font-black text-black">Actualizar</button>
            </div>
          </div>
        )}
        {needBackup && tab !== 'settings' && (
          <div className="safe-t pt-3">
            <div className="flex items-center gap-3 rounded-2xl border border-fire/40 bg-fire/10 p-3">
              <DatabaseBackup className="shrink-0 text-fire" />
              <div className="min-w-0 flex-1 text-sm"><b>Haz un respaldo</b><div className="text-zinc-400">{settings.lastBackup ? 'Hace más de una semana del último.' : 'Aún no has guardado ninguno.'}</div></div>
              <button onClick={() => setTab('settings')} className="h-10 shrink-0 rounded-lg bg-fire px-3 text-sm font-black text-black">Ir</button>
              <button onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, backupSnooze: new Date().toISOString() } }))} className="h-10 shrink-0 px-1 text-xs font-bold text-zinc-400">Luego</button>
            </div>
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            {tab === 'train' && (
              <DayView state={state} setState={setState} dayId={dayId} setDayId={setDayId} startTimer={startTimer} stopTimer={() => setTimer(null)}
                onCelebrate={setCel} onToast={setToast} onOpenMap={(id) => { setMapDay(id); setTab('muscles') }} />
            )}
            {tab === 'muscles' && <MusclesTab state={state} mapDay={mapDay} setMapDay={setMapDay} />}
            {tab === 'stats' && (
              <Suspense fallback={<div className="py-20 text-center text-zinc-500">Cargando gráficas…</div>}>
                <Stats state={state} setState={setState} />
              </Suspense>
            )}
            {tab === 'settings' && <Settings state={state} setState={setState} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <DialogHost />
      <Toast msg={toast} onClose={() => setToast(null)} />
      <Celebration info={cel} onClose={() => setCel(null)} />
      <RestTimer timer={timer} setTimer={setTimer} notify={settings.notifyRest} voice={settings.voice !== false} />

      <nav className="safe-b fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto grid h-[4.5rem] max-w-xl grid-cols-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={cn('relative flex flex-col items-center justify-center gap-1 text-xs font-bold', tab === id ? 'text-neon' : 'text-zinc-500')}>
              {tab === id && <motion.span layoutId="tabbar" className="absolute top-0 h-0.5 w-10 rounded-full bg-neon shadow-[0_0_8px_#22c55e]" />}
              <Icon size={24} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

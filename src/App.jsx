import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MotionConfig, motion } from 'framer-motion'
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
import { useBack } from './back'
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
const TIMER_KEY = 'irontrack6d:timer'

/** Si el móvil recarga la página a mitad del descanso, el contador sigue donde iba */
function loadTimer() {
  try { const t = JSON.parse(localStorage.getItem(TIMER_KEY)); return t?.end > Date.now() ? t : null } catch { return null }
}
/** Día que se abre al entrar: el que esté a medias, o el de hoy */
function initialDay({ routine, drafts }) {
  const recent = routine.find((d) => { const x = drafts[d.id]; return x?._start && Date.now() - (x._last || x._start) < 8 * 3600000 })
  const today = (new Date().getDay() + 6) % 7 // lunes = 0
  return (recent || routine[Math.min(today, routine.length - 1)])?.id
}

export default function App() {
  const [state, setState] = useStore()
  const [tab, setTabRaw] = useState('train')
  const [timer, setTimer] = useState(loadTimer)
  const [focus, setFocus] = useState(false) // pantalla completa de la serie
  const [live, setLive] = useState(false) // hay una serie en curso
  const [mapDay, setMapDay] = useState(null)
  const [cel, setCel] = useState(null)
  const [toast, setToast] = useState(null)
  const [dayId, setDayId] = useState(() => initialDay(state))
  const { settings } = state

  // Al volver a Entrenar se conserva el punto donde ibas
  const trainScroll = useRef(0)
  const setTab = (t) => { if (tab === 'train' && t !== 'train') trainScroll.current = window.scrollY; setTabRaw(t) }
  useLayoutEffect(() => { window.scrollTo(0, tab === 'train' ? trainScroll.current : 0) }, [tab])
  useBack(tab !== 'train', () => setTab('train'))

  useEffect(() => {
    try { timer ? localStorage.setItem(TIMER_KEY, JSON.stringify(timer)) : localStorage.removeItem(TIMER_KEY) } catch { /* sin espacio */ }
  }, [timer])

  // Pide al navegador que no borre los datos
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}) }, [])

  useEffect(() => { configure({ clips: settings.voiceClips !== false, name: settings.voiceName || '', rate: settings.voiceRate || 1, pitch: settings.voicePitch || 1 }) }, [settings.voiceClips, settings.voiceName, settings.voiceRate, settings.voicePitch])

  // Pantalla encendida mientras se entrena
  useEffect(() => {
    if (!settings.keepAwake || (tab !== 'train' && !live) || !('wakeLock' in navigator)) return
    let lock
    const req = async () => { try { lock = await navigator.wakeLock.request('screen') } catch { /* denegado */ } }
    req()
    const vis = () => { if (document.visibilityState === 'visible') req() }
    document.addEventListener('visibilitychange', vis)
    return () => { document.removeEventListener('visibilitychange', vis); lock?.release?.().catch(() => {}) }
  }, [tab, live, settings.keepAwake])

  const startTimer = useCallback((secs, next) => {
    unlockAudio()
    if (!(secs > 0)) return
    setTimer({ id: Date.now(), end: Date.now() + secs * 1000, total: secs * 1000, next })
  }, [])

  const stopTimer = useCallback(() => setTimer(null), [])
  const closeToast = useCallback(() => setToast(null), [])

  const [update, setUpdate] = useState(false)
  useEffect(() => { const f = () => setUpdate(true); window.addEventListener('app-update', f); return () => window.removeEventListener('app-update', f) }, [])

  const needBackup = state.sessions.length > 0
    && (!settings.lastBackup || Date.now() - new Date(settings.lastBackup).getTime() > 7 * DAY)
    && (!settings.backupSnooze || Date.now() - new Date(settings.backupSnooze).getTime() > 3 * DAY)

  return (
    <MotionConfig reducedMotion="user">
    <div className="mx-auto min-h-full max-w-xl bg-bg">
      <main className={cn('px-4', timer ? 'pb-[calc(15rem+env(safe-area-inset-bottom))]' : 'pb-[calc(7rem+env(safe-area-inset-bottom))]')}>
        {update && (
          <div className="safe-t pt-3">
            <div className="flex items-center gap-3 rounded-2xl border border-go/40 bg-go/10 p-3">
              <div className="min-w-0 flex-1 text-sm"><b className="text-go">Nueva versión disponible</b><div className="text-zinc-400">Toca para actualizar (tus datos se conservan).</div></div>
              <button onClick={() => location.reload()} className="h-10 shrink-0 rounded-lg bg-go px-3 text-sm font-black text-black">Actualizar</button>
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
        {/* Entrenar no se desmonta: la serie en curso sigue aunque mires otra pestaña */}
        <div hidden={tab !== 'train'}>
          <DayView state={state} setState={setState} dayId={dayId} setDayId={setDayId} startTimer={startTimer} stopTimer={stopTimer}
            onCelebrate={setCel} onToast={setToast} onLive={setLive} timer={timer} setTimer={setTimer} focus={focus} setFocus={setFocus} onOpenMap={(id) => { setMapDay(id); setTab('muscles') }} />
        </div>
        {tab !== 'train' && (
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}>
            {tab === 'muscles' && <MusclesTab state={state} mapDay={mapDay} setMapDay={setMapDay} />}
            {tab === 'stats' && (
              <Suspense fallback={<div className="py-20 text-center text-zinc-400">Cargando gráficas…</div>}>
                <Stats state={state} setState={setState} />
              </Suspense>
            )}
            {tab === 'settings' && <Settings state={state} setState={setState} />}
          </motion.div>
        )}
      </main>

      {live && tab !== 'train' && (
        <button onClick={() => setTab('train')} className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto flex h-14 max-w-xl items-center justify-center gap-2 rounded-2xl bg-fire font-black text-black shadow-2xl shadow-black/60 active:scale-[.98]">
          Serie en curso: volver
        </button>
      )}
      <DialogHost />
      <Toast msg={toast} onClose={closeToast} />
      <Celebration info={cel} onClose={() => setCel(null)} />
      <RestTimer hidden={focus && tab === 'train'} onOpen={() => { setTab('train'); setFocus(true) }} timer={timer} setTimer={setTimer} notify={settings.notifyRest} voice={settings.voice !== false} />

      <nav className="safe-b fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto grid h-[4.5rem] max-w-xl grid-cols-4">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setTab(id)} className={cn('relative flex flex-col items-center justify-center gap-1 text-xs font-bold', tab === id ? 'text-white' : 'text-zinc-400')} aria-current={tab === id ? 'page' : undefined}>
              {tab === id && <motion.span layoutId="tabbar" className="absolute top-0 h-0.5 w-10 rounded-full bg-go" />}
              <Icon size={24} />{label}
            </button>
          ))}
        </div>
      </nav>
    </div>
    </MotionConfig>
  )
}

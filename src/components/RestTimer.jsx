import { useEffect, useRef, useState } from 'react'
import { Maximize2, SkipForward, Timer } from 'lucide-react'
import { buzz, tone } from '../utils'
import { nextRest, speak } from '../coach'

async function notifyDone() {
  const opts = { body: 'Descanso terminado: ¡a por la siguiente serie!', tag: 'irontrack-rest', icon: './icon-192.png', vibrate: [200, 100, 200] }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return reg.showNotification('IronTrack 6D', opts)
    new Notification('IronTrack 6D', opts)
  } catch { /* sin notificaciones */ }
}

export default function RestTimer({ timer, setTimer, notify, voice, hidden, onOpen }) {
  const [now, setNow] = useState(Date.now())
  const fired = useRef(null)
  const ticked = useRef('')

  useEffect(() => {
    if (!timer) return
    const i = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(i)
  }, [timer])

  // Aviso con la app en segundo plano
  useEffect(() => {
    if (!timer || !notify || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const t = setTimeout(() => { if (document.hidden) notifyDone() }, Math.max(0, timer.end - Date.now()))
    return () => clearTimeout(t)
  }, [timer?.end, notify]) // eslint-disable-line react-hooks/exhaustive-deps

  const left = timer ? Math.max(0, timer.end - now) : 0
  const finished = timer && left === 0
  const secs = Math.ceil(left / 1000)

  // Últimos 3 segundos: un pitido por segundo
  useEffect(() => {
    if (!timer || finished || secs < 1 || secs > 3) return
    const k = `${timer.id}:${secs}`
    if (ticked.current === k) return
    ticked.current = k
    tone(660, 0.16, 0.22); buzz(30)
  }, [secs, timer, finished])

  useEffect(() => {
    if (!finished || fired.current === timer.id) return
    fired.current = timer.id
    tone(988, 0.4, 0.28); buzz([200, 100, 200])
    if (voice) speak(nextRest())
    const t = setTimeout(() => setTimer(null), 3500)
    return () => clearTimeout(t)
  }, [finished, timer, setTimer])

  if (!timer || hidden) return null
  const pct = Math.min(100, Math.max(0, 100 - (left / timer.total) * 100))
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')

  return (
    <div className="fixed left-0 right-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 px-3 pop">
      <div role="timer" className={`mx-auto max-w-xl overflow-hidden rounded-2xl border shadow-2xl shadow-black/60 ${finished ? 'border-neon bg-neon/15' : 'border-fire/60 bg-card'}`}>
        <div className="h-1.5 bg-line"><div className={`h-full transition-all duration-200 ${finished ? 'bg-neon' : 'bg-fire'}`} style={{ width: `${pct}%` }} /></div>
        <div className="flex items-center gap-3 p-3">
          <Timer className={`hidden shrink-0 min-[360px]:block ${finished ? 'text-neon' : 'text-fire'}`} size={26} />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-400">{finished ? '¡A por la siguiente!' : 'Descanso'}</div>
            <div className={`text-3xl min-[360px]:text-4xl cast [font-stretch:85%] tabular-nums leading-none ${finished ? 'text-neon' : 'text-white'}`}>{mm}:{ss}</div>
          </div>
          {!finished && (
            <button onClick={() => setTimer({ ...timer, end: timer.end + 15000, total: timer.total + 15000 })}
              className="h-14 min-w-16 rounded-xl bg-card2 px-3 font-bold active:scale-95 flex items-center gap-1">+15 s</button>
          )}
          <button onClick={() => setTimer(null)}
            className="h-14 min-w-16 rounded-xl bg-fire px-3 font-bold text-black active:scale-95 flex items-center gap-1">
            <SkipForward size={18} />{finished ? 'Ok' : 'Saltar'}
          </button>
        </div>
        {timer.next && <button onClick={onOpen} className="flex min-h-11 w-full items-center gap-2 border-t border-line bg-bg/40 px-3 py-1.5 text-left text-sm text-zinc-300"><span className="min-w-0 flex-1 truncate">Sigue: <b className="text-white">{timer.next}</b></span><Maximize2 size={16} className="shrink-0" /></button>}
      </div>
    </div>
  )
}

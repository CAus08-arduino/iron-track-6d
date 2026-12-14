import { useEffect, useRef, useState } from 'react'
import { ClipboardCopy, ClipboardPaste, Download, RotateCcw, Trash2, Upload } from 'lucide-react'
import { askConfirm } from '../dialog'
import { BAR_OPTIONS } from '../data'
import { defaultState, validateBackup } from '../store'
import { dkey, fmtDate } from '../utils'
import { cn } from '../ui'
import { listVoices, testVoice } from '../coach'
import logo from '../assets/logo.webp'

function Toggle({ on, onChange, label, hint }) {
  return (
    <button onClick={() => onChange(!on)} role="switch" aria-checked={on} className="flex w-full items-center gap-3 rounded-xl bg-bg p-3 text-left">
      <div className="min-w-0 flex-1"><div className="text-sm font-bold">{label}</div>{hint && <div className="text-xs text-zinc-500">{hint}</div>}</div>
      <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-neon' : 'bg-zinc-700')}>
        <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all', on ? 'left-[1.4rem]' : 'left-0.5')} />
      </span>
    </button>
  )
}

const btn = 'flex h-14 w-full items-center justify-center gap-2 rounded-xl font-bold active:scale-[.98]'

export default function Settings({ state, setState }) {
  const file = useRef()
  const [msg, setMsg] = useState('')
  const [voiceMsg, setVoiceMsg] = useState('')
  const [paste, setPaste] = useState('')
  const [persisted, setPersisted] = useState(null)
  useEffect(() => { navigator.storage?.persisted?.().then(setPersisted).catch(() => {}) }, [])
  const wakeOk = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  const notifOk = typeof Notification !== 'undefined'
  const toggleNotify = async (v) => {
    if (!v) return set({ notifyRest: false })
    try { const r = await Notification.requestPermission(); set({ notifyRest: r === 'granted' }); if (r !== 'granted') setMsg('El navegador no concedió permiso de notificaciones.') }
    catch { setMsg('Este navegador no permite notificaciones.') }
  }
  const askPersist = async () => {
    try { const ok = await navigator.storage.persist(); setPersisted(ok); setMsg(ok ? 'Almacenamiento protegido: el navegador no borrará tus datos.' : 'El navegador no lo concedió. Instala la app en la pantalla de inicio y vuelve a intentarlo.') }
    catch { setMsg('Este navegador no permite proteger el almacenamiento.') }
  }
  const set = (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))

  const backupJson = () => JSON.stringify({ app: 'irontrack-6d', version: 1, exportedAt: new Date().toISOString(), data: state }, null, 2)

  const exportData = async () => {
    const filename = `irontrack6d-backup-${dkey(new Date())}.json`
    try {
      const dl = window.claude?.use ? await window.claude.use('downloads') : null
      if (dl) { await dl.save({ filename, data: backupJson() }); set({ lastBackup: new Date().toISOString() }); return setMsg('Respaldo exportado.') }
    } catch { /* se prueba la descarga normal */ }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([backupJson()], { type: 'application/json' }))
    a.download = filename
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    set({ lastBackup: new Date().toISOString() })
    setMsg('Respaldo exportado. Si no se descargó, usa «Copiar respaldo».')
  }

  const copyData = async () => {
    try { await navigator.clipboard.writeText(backupJson()); set({ lastBackup: new Date().toISOString() }); setMsg('Respaldo copiado al portapapeles. Pégalo en un archivo o nota.') }
    catch { setMsg('No se pudo copiar automáticamente.') }
  }

  const restore = async (text) => {
    try {
      const next = validateBackup(JSON.parse(text))
      if (!next) throw new Error()
      if (!(await askConfirm(`Se reemplazarán tus datos actuales por el respaldo (${next.sessions.length} sesiones). ¿Continuar?`, { confirmText: 'Importar', danger: true }))) return
      setState(next)
      setPaste('')
      setMsg('Respaldo importado correctamente.')
    } catch { setMsg('Archivo no válido: no es un respaldo de IronTrack.') }
  }

  const importData = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) restore(await f.text())
  }

  return (
    <div className="space-y-4">
      <img src={logo} alt="IronTrack 6D · Sangre y Acero" className="mx-auto mt-3 h-44 w-44 mix-blend-lighten safe-t" />
      <h1 className="text-2xl font-black">Ajustes</h1>

      <section className="space-y-4 rounded-2xl border border-line bg-card p-4">
        <h2 className="font-bold">Equipo</h2>
        <div>
          <div className="mb-1 text-xs uppercase text-zinc-400">Barra por defecto (constructor de barra)</div>
          <div className="grid grid-cols-2 gap-2">
            {BAR_OPTIONS.map((o) => (
              <button key={o.kg} onClick={() => set({ barKg: o.kg })}
                className={`rounded-xl px-3 py-2.5 text-left ${state.settings.barKg === o.kg ? 'bg-neon text-black' : 'bg-card2'}`}>
                <div className="text-sm font-bold leading-tight">{o.label}</div><div className="text-lg font-black">{o.sub}</div>
              </button>
            ))}
          </div>
        </div>
        <label className="block text-xs uppercase text-zinc-400">Sesiones mínimas por semana para la racha
          <input type="number" inputMode="numeric" min="1" max="7" value={state.settings.weekMin}
            onChange={(e) => set({ weekMin: Math.min(7, Math.max(1, parseInt(e.target.value, 10) || 1)) })}
            className="mt-1 h-12 w-full rounded-xl border border-line bg-bg px-3 text-base text-white outline-none focus:border-neon" />
        </label>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-card p-4">
        <h2 className="font-bold">Aplicación</h2>
        <Toggle on={state.settings.keepAwake} onChange={(v) => set({ keepAwake: v })} label="Mantener la pantalla encendida al entrenar"
          hint={wakeOk ? 'Evita que el móvil se bloquee entre series.' : 'Tu navegador no lo permite.'} />
        {notifOk && <Toggle on={state.settings.notifyRest} onChange={toggleNotify} label="Aviso al terminar el descanso"
          hint="Notificación si la app está en segundo plano. Funciona mejor con la app instalada." />}
        <Toggle on={state.settings.voice !== false} onChange={(v) => set({ voice: v })} label="Voz del coach"
          hint="Frases motivadoras durante las series." />
        <Toggle on={state.settings.voiceClips !== false} onChange={(v) => set({ voiceClips: v })} label="Usar voz grabada (ElevenLabs)"
          hint="Audios incluidos en la app: suenan naturales y funcionan sin conexión. Si la apagas se usa la voz del móvil." />
        <div className="space-y-3 rounded-xl bg-bg p-3">
          <p className="text-[11px] text-zinc-500">Voz, velocidad y tono se aplican solo a la voz del móvil.</p>
          <label className="block text-xs uppercase text-zinc-400">Voz
            <select value={state.settings.voiceName || ''} onChange={(e) => set({ voiceName: e.target.value })}
              className="mt-1 h-12 w-full rounded-xl border border-line bg-card px-3 text-base normal-case text-white">
              <option value="">Automática</option>
              {listVoices().map((v) => <option key={v.name + v.lang} value={v.name}>{v.name} ({v.lang}){v.localService ? '' : ' · en línea'}</option>)}
            </select>
          </label>
          <label className="block text-xs uppercase text-zinc-400">Velocidad: {(state.settings.voiceRate || 1).toFixed(2)}
            <input type="range" min="0.7" max="1.4" step="0.05" value={state.settings.voiceRate || 1} onChange={(e) => set({ voiceRate: Number(e.target.value) })} className="mt-1 w-full accent-green-500" />
          </label>
          <label className="block text-xs uppercase text-zinc-400">Tono: {(state.settings.voicePitch || 1).toFixed(2)}
            <input type="range" min="0.6" max="1.5" step="0.05" value={state.settings.voicePitch || 1} onChange={(e) => set({ voicePitch: Number(e.target.value) })} className="mt-1 w-full accent-green-500" />
          </label>
          <button onClick={async () => { setVoiceMsg('Probando…'); const r = await testVoice(); setVoiceMsg((r.ok ? '✅ ' : '⚠️ ') + r.msg) }}
            className="h-11 w-full rounded-lg bg-neon/15 text-sm font-black text-neon active:scale-[.98]">Probar voz del coach</button>
          {voiceMsg && <p className="mt-2 text-xs text-zinc-300">{voiceMsg}</p>}
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-bg p-3">
          <div className="min-w-0 flex-1"><div className="text-sm font-bold">Protección de datos</div>
            <div className="text-xs text-zinc-500">{persisted ? 'Almacenamiento persistente activo.' : 'El navegador podría borrar los datos si le falta espacio.'}</div></div>
          {!persisted && persisted !== null && <button onClick={askPersist} className="h-10 shrink-0 rounded-lg bg-neon px-3 text-sm font-black text-black">Proteger</button>}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-card p-4">
        <h2 className="font-bold">Respaldo de datos</h2>
        <p className="text-xs text-zinc-500">Último respaldo: {state.settings.lastBackup ? fmtDate(state.settings.lastBackup) : 'nunca'}</p>
        <p className="text-sm text-zinc-400">{state.sessions.length} sesiones guardadas en este dispositivo. Exporta un respaldo con frecuencia para no perder tu historial.</p>
        <button onClick={exportData} className={`${btn} bg-neon text-black`}><Download /> Exportar respaldo (JSON)</button>
        <button onClick={copyData} className={`${btn} bg-card2`}><ClipboardCopy /> Copiar respaldo</button>
        <button onClick={() => file.current.click()} className={`${btn} bg-card2`}><Upload /> Importar archivo</button>
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={3} placeholder="…o pega aquí el JSON del respaldo"
          className="w-full rounded-xl border border-line bg-bg p-3 text-sm outline-none focus:border-neon" />
        {paste.trim() && <button onClick={() => restore(paste)} className={`${btn} bg-fire text-black`}><ClipboardPaste /> Importar texto pegado</button>}
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={importData} />
        {msg && <p className="text-center text-sm text-fire">{msg}</p>}
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-card p-4">
        <h2 className="font-bold">Zona de peligro</h2>
        <button onClick={async () => { if (await askConfirm('¿Restaurar la rutina original? Tu historial se conserva.')) setState((s) => ({ ...s, routine: defaultState().routine })) }}
          className={`${btn} bg-card2`}><RotateCcw /> Restaurar rutina original</button>
        <button onClick={async () => { if (await askConfirm('¿Borrar TODO el historial y ajustes? No se puede deshacer. Exporta antes un respaldo.', { confirmText: 'Borrar todo', danger: true })) setState(defaultState()) }}
          className={`${btn} bg-red-950 text-red-400`}><Trash2 /> Borrar todos los datos</button>
      </section>
      <p className="pb-4 text-center text-xs text-zinc-600">IronTrack 6D · versión {typeof __BUILD__ === 'undefined' ? 'dev' : __BUILD__}</p>
      <button onClick={async () => { try { const rs = await navigator.serviceWorker?.getRegistrations(); await Promise.all((rs || []).map((r) => r.unregister())); for (const k of await caches.keys()) await caches.delete(k) } catch { /* nada */ } location.reload() }}
        className="mx-auto mb-6 block h-10 rounded-lg bg-card2 px-4 text-sm font-bold text-zinc-300">Forzar actualización (borra la caché, no tus datos)</button>
    </div>
  )
}

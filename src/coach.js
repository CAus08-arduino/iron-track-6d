import { audioCtx } from './utils'

// Coach de voz: Web Speech API (voces del propio móvil, sin MP3, funciona offline si hay voz local)
const ok = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
export const voiceSupported = () => ok() || clipsAvailable()

export const PHRASES = {
  start: [
    '¡Sin dolor no hay gloria! Agarra esa barra y ve a reclamar lo que es tuyo.',
    '¡Hoy entrenamos hasta sudar sangre si hace falta, pero no damos ni un paso atrás!',
    '¡El hierro se forja en el fuego y los guerreros en la tormenta! ¡A darle!',
    '¡Deja el miedo afuera, aquí adentro solo manda tu voluntad!',
    '¡Nadie dijo que fuera fácil; si cualquiera pudiera hacerlo, no tendría mérito!',
    '¡RESPIRA HONDO Y EMPUJA COMO SI TE DEBIERA DINERO!',
  ],
  during: [
    '¡Sin dolor no hay gloria, aguanta ese fuego y saca dos más!',
    '¡Que tiemblen los músculos, que queme el alma, pero esa barra no se rinde!',
    '¡Sigue empujando hasta que sudes sangre, hoy no hay piedad!',
    '¡El dolor es la debilidad abandonando tu cuerpo! ¡No te detengas!',
    '¡Cuando sientas que mueres, apenas llevas la mitad de lo que eres capaz!',
    '¡Donde otros sueltan y lloran, tú aprietas los dientes y conquistas!',
    '¡Cada gota de sudor hoy es respeto y poder mañana!',
    '¡No negocies con el cansancio! ¡Tú mandas sobre este cuerpo!',
    '¡Conviértete en una máquina imparable! ¡Una repetición más, con todo!',
    '¡El músculo crece cuando la mente se niega a morir! ¡Empuja!',
    '¡Sin sacrificio no hay victoria, rompe tus propios límites ahora mismo!',
    '¡Que arda cada fibra! ¡Hoy nos ganamos el rango a pulso!',
    '¡Muere en la raya si es necesario, pero termina esta serie como un rey!',
  ],
  finish: [
    '¡Victoria absoluta! Suelta el hierro, respira y siente el poder en tus venas.',
    '¡Así se escribe la gloria! Toma aire, que la siguiente ronda será aún más brutal.',
    '¡Sobreviviste al fuego! Recupera el aliento, el hierro te espera de vuelta.',
    '¡Brutal! Hoy demostraste de qué pasta están hechos los verdaderos campeones.',
    '¡Respira hondo y baja las pulsaciones; la guerra todavía no termina!',
  ],
  rest: [
    '¡Se acabó la tregua! Vuelve a agarrar la barra y demuestra quién manda.',
    '¡Arriba otra vez! Sin dolor no hay gloria, vamos a destruir la siguiente serie.',
  ],
  ready: '¡PREPÁRATE, CAMPEÓN!',
  hello: '¡COACH ACTIVADO! ¡HOY SE ENTRENA COMO CAMPEÓN!',
}

let voice = null
const prefs = { name: '', rate: 1, pitch: 1 }
export function configure(p) { Object.assign(prefs, p); clipsOn = p.clips !== false; pickVoice() }
export const listVoices = () => (ok() ? speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang)) : [])
function pickVoice() {
  if (!ok()) return
  const vs = listVoices()
  const chosen = prefs.name && vs.find((v) => v.name === prefs.name)
  if (chosen) { voice = chosen; return }
  const rank = (v) => ['es-MX', 'es-US', 'es-ES'].findIndex((l) => v.lang.replace('_', '-').toLowerCase() === l.toLowerCase())
  const score = (v) => (rank(v) < 0 ? 9 : rank(v)) * 2 + (v.localService ? 0 : 1) // prefiere voz local (offline)
  voice = vs.sort((a, b) => score(a) - score(b))[0] || null
}
if (ok()) {
  pickVoice()
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
}

/** Mezclar con otra música en vez de pausarla (Audio Session API, donde exista) */
export function mixWithOthers() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch { /* no soportado */ }
}

export const status = { started: 0, error: '' }

// ---- Audios grabados (ElevenLabs) reproducidos con Web Audio: no pausan tu música ----
const FILES = import.meta.glob('./assets/voice/*.mp3', { eager: true, query: '?url', import: 'default' })
const URLS = {}
for (const [path, url] of Object.entries(FILES)) URLS[path.split('/').pop().replace('.mp3', '')] = url
const TEXT_KEY = new Map()
for (const g of ['start', 'during', 'finish', 'rest']) PHRASES[g].forEach((tx, i) => TEXT_KEY.set(tx, `${g}-${i}`))
TEXT_KEY.set(PHRASES.ready, 'ready'); TEXT_KEY.set(PHRASES.hello, 'hello')
export const clipsAvailable = () => Object.keys(URLS).length > 0
const buffers = new Map()
let src = null
let clipsOn = true
let playing = false
async function playClip(key) {
  const c = audioCtx()
  if (!c || !URLS[key]) return false
  try {
    let buf = buffers.get(key)
    if (!buf) {
      const res = await fetch(URLS[key])
      buf = await c.decodeAudioData(await res.arrayBuffer())
      buffers.set(key, buf)
    }
    stopClip()
    const s = c.createBufferSource(), g = c.createGain()
    s.buffer = buf; g.gain.value = 1
    s.connect(g); g.connect(c.destination)
    s.onended = () => { if (src === s) { playing = false; src = null } }
    src = s; playing = true; status.started = Date.now(); status.error = ''
    s.start()
    return true
  } catch (e) { status.error = String(e?.message || e); return false }
}
function stopClip() { try { src?.stop() } catch { /* ya parado */ } src = null; playing = false }

/** Llamar dentro de un toque: dice algo de verdad para desbloquear la voz en móviles */
export function primeSpeech(text = '') {
  mixWithOthers()
  if (text) speak(text)
}

export function speak(text) {
  if (!text) return
  const key = TEXT_KEY.get(text)
  if (clipsOn && key && URLS[key]) {
    stopSpeak()
    playClip(key).then((done) => { if (!done) speakTTS(text) })
    return
  }
  speakTTS(text)
}

function speakTTS(text) {
  if (!ok() || !text) return
  try {
    const go = () => {
      const u = new SpeechSynthesisUtterance(text)
      if (!voice) pickVoice()
      if (voice) { u.voice = voice; u.lang = voice.lang } else u.lang = 'es-MX'
      u.rate = prefs.rate; u.pitch = prefs.pitch; u.volume = 1
      u.onstart = () => { status.started = Date.now(); status.error = '' }
      u.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') status.error = e.error || 'error' }
      speechSynthesis.speak(u)
    }
    if (speechSynthesis.paused) speechSynthesis.resume()
    if (speechSynthesis.speaking || speechSynthesis.pending) {
      speechSynthesis.cancel()
      setTimeout(go, 80) // Chrome Android pierde la frase si se habla justo tras cancel()
    } else go()
  } catch { /* sin voz */ }
}

/** Prueba la voz y devuelve un diagnóstico legible */
export function testVoice() {
  return new Promise((resolve) => {
    if (!ok() && !(clipsOn && clipsAvailable())) return resolve({ ok: false, msg: 'Este navegador no tiene voz (Web Speech). Prueba con Chrome.' })
    pickVoice()
    const before = status.started
    status.error = ''
    speak(PHRASES.hello)
    setTimeout(() => {
      const n = ok() ? speechSynthesis.getVoices().length : 0
      if (status.started > before) resolve({ ok: true, msg: `Voz: ${clipsOn && clipsAvailable() ? 'grabada (ElevenLabs)' : voice ? `${voice.name} (${voice.lang})` : 'predeterminada'}` })
      else resolve({
        ok: false,
        msg: status.error
          ? `La voz falló (${status.error}).`
          : n === 0
            ? 'Tu móvil no tiene ninguna voz de texto a voz instalada. Ve a Ajustes de Android → Texto a voz y descarga español.'
            : 'El navegador no reprodujo la voz. Sube el volumen multimedia, revisa que no esté en silencio y vuelve a probar.',
      })
    }, 1800)
  })
}
export const stopSpeak = () => { stopClip(); if (ok()) try { speechSynthesis.cancel() } catch { /* nada */ } }
export const isSpeaking = () => playing || (ok() && speechSynthesis.speaking)

/** Bolsa aleatoria sin repeticiones seguidas */
export function bag(list) {
  let q = []
  return () => {
    if (!q.length) q = [...list].sort(() => Math.random() - 0.5)
    return q.pop()
  }
}
export const nextStart = bag(PHRASES.start)
export const nextDuring = bag(PHRASES.during)
export const nextFinish = bag(PHRASES.finish)
export const nextRest = bag(PHRASES.rest)

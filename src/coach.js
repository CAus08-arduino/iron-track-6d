// Coach de voz: Web Speech API (voces del propio móvil, sin MP3, funciona offline si hay voz local)
const ok = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
export const voiceSupported = ok

export const PHRASES = {
  start: [
    '¡Vamos con todo, técnica perfecta!',
    '¡Enfócate, esta serie cuenta!',
    '¡Pecho arriba, espalda pegada al banco!',
    '¡Respira hondo y empuja con fuerza!',
    '¡A romperla, tú puedes con esto!',
  ],
  during: [
    '¡Controla la bajada, no hagas trampa!',
    '¡Aprieta el abdomen, tú puedes!',
    '¡Dos repeticiones más, ahí es donde creces!',
    '¡No te rindas ahora, empújala!',
    '¡Mantén los codos firmes, sin rebotar!',
    '¡Esa es la fuerza, sigue así!',
    '¡Respira, controla y sube con potencia!',
    '¡El dolor de hoy es el músculo de mañana!',
    '¡Una más! ¡Dame todo lo que tienes!',
    '¡Concéntrate en el músculo, siente cada repetición!',
    '¡Nada de prisas, calidad en cada rep!',
    '¡Tú mandas, que no mande la barra!',
  ],
  finish: [
    '¡Excelente serie! Suelta la barra y respira.',
    '¡Brutal! Aprovecha tu descanso.',
    '¡Así se hace! Recupera el aliento.',
    '¡Serie lista! Hidrátate y relaja los hombros.',
    '¡Eso es trabajo de campeón!',
  ],
  rest: '¡Tiempo! Prepárate para la siguiente serie',
}

let voice = null
function pickVoice() {
  if (!ok()) return
  const vs = speechSynthesis.getVoices().filter((v) => /^es/i.test(v.lang))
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

/** Llamar dentro de un toque: desbloquea la voz en móviles */
export function primeSpeech() {
  if (!ok()) return
  mixWithOthers()
  try {
    const u = new SpeechSynthesisUtterance(' ')
    u.volume = 0
    speechSynthesis.speak(u)
  } catch { /* sin voz */ }
}

export function speak(text) {
  if (!ok() || !text) return
  try {
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    if (!voice) pickVoice()
    if (voice) { u.voice = voice; u.lang = voice.lang } else u.lang = 'es-MX'
    u.rate = 1.08; u.pitch = 1.12; u.volume = 1
    speechSynthesis.speak(u)
  } catch { /* sin voz */ }
}
export const stopSpeak = () => { if (ok()) try { speechSynthesis.cancel() } catch { /* nada */ } }
export const isSpeaking = () => ok() && speechSynthesis.speaking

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

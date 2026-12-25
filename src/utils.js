import confetti from 'canvas-confetti'

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)

/** Interpreta el objetivo de repeticiones de un ejercicio */
export function parseTarget(reps = '') {
  const s = String(reps).trim().toLowerCase()
  if (/fallo/.test(s)) return { mode: 'fail' }
  // Tiempo: "40 seg", "45s", "1 min"
  const tm = s.match(/^(\d+(?:[.,]\d+)?)\s*(seg(?:undos?)?|s|min(?:utos?)?)\.?$/)
  if (tm) {
    const n = Math.round(parseFloat(tm[1].replace(',', '.')) * (tm[2].startsWith('m') ? 60 : 1))
    return { mode: 'time', min: n, max: n }
  }
  // Ciclos fijos: "1 ciclo", "2 ciclos" (cada serie = N ciclos, no se pregunta nada)
  const cy = s.match(/^(\d+)\s*ciclos?$/)
  if (cy) return { mode: 'cycle', min: +cy[1], max: +cy[1] }
  const r = s.match(/^(\d+)\s*[-–]\s*(\d+)$/)
  if (r) return { mode: 'reps', min: +r[1], max: +r[2] }
  if (/^\d+$/.test(s)) return { mode: 'reps', min: +s, max: +s }
  return { mode: 'free' }
}

/** ¿El ejercicio se hace con carga? (para no guardar por despiste una serie con 0 kg) */
export function needsWeight(ex) {
  if (['time', 'fail'].includes(parseTarget(ex.reps).mode)) return false
  return /barra|disco|mancuerna|press|curl|remo|encogimiento|p[aá]jaros|rompecr|pullover|sentadilla|peso muerto|polea|jal[oó]n|kettlebell|pesa/i.test(ex.name) && !/sin peso/i.test(ex.name)
}

/** Con carga y sin peso apuntado. Un "0" puesto a propósito vale. */
export function missingWeight(ex, s, d) {
  const kg = s.kg !== '' ? s.kg : d.kg
  return needsWeight(ex) && s.tech !== 'Calentamiento' && kg !== '0' && !num(kg)
}

/** Suma `d` a un valor escrito (o al que se ve en gris) sin bajar de 0 */
export function bump(value, fallback, d) {
  buzz(8)
  return String(Math.max(0, Math.round((num(value !== '' ? value : fallback) + d) * 100) / 100))
}

/** Calor del disco (0-1) según el tiempo bajo tensión; sin objetivo, al rojo vivo a los 40 s */
export const heatAt = (secs, target) => Math.min(1, (secs / (target || 40)) ** 0.8)

/** Serie de trabajo completada (el calentamiento no cuenta para volumen, récords ni progresión) */
export const isWork = (s) => s.done && s.tech !== 'Calentamiento'

export const num = (v) => {
  const n = parseFloat(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : 0
}

export const fmtKg = (n) => (Math.round(n * 100) / 100).toString()

/** "20 kg x 9, 9, 8, 8" o "20x9, 22.5x8" si cambian los pesos */
export function formatPrev(sets, mode) {
  const s = sets.filter(isWork)
  if (!s.length) return null
  const unit = mode === 'time' ? 's' : mode === 'cycle' ? ' ciclo' : ''
  const kgs = [...new Set(s.map((x) => num(x.kg)))]
  if (kgs.length === 1) {
    const k = kgs[0]
    return `${k ? fmtKg(k) + ' kg x ' : ''}${s.map((x) => num(x.reps) + unit).join(', ')}`
  }
  return s.map((x) => `${fmtKg(num(x.kg))}x${num(x.reps)}${unit}`).join(', ')
}

/** Doble progresión: ¿se alcanzó el máximo del rango en todas las series? */
export function shouldProgress(ex, prevSets) {
  const t = parseTarget(ex.reps)
  if (t.mode !== 'reps' || !prevSets) return false
  const done = prevSets.filter(isWork)
  if (done.length < ex.sets) return false
  return done.slice(0, ex.sets).every((s) => num(s.reps) >= t.max && num(s.kg) > 0)
}

export const emptySet = () => ({ kg: '', reps: '', tech: 'Normal', done: false })

export function fillSets(sets = [], count) {
  const out = sets.slice(0, Math.max(count, sets.length))
  while (out.length < count) out.push(emptySet())
  return out
}

/** Lunes de la semana de una fecha, en formato YYYY-MM-DD local */
export function weekStart(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return dkey(x)
}
export function dkey(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

export function sessionVolume(session) {
  let v = 0
  for (const sets of Object.values(session.entries))
    for (const s of sets) if (isWork(s)) v += num(s.kg) * num(s.reps)
  return v
}

// ---- Audio / vibración ----
let ctx
export function unlockAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* sin audio */ }
}
// ---- Rangos ----
export const RANKS = [
  { name: 'Novato de Hierro', min: 0 },
  { name: 'Aprendiz de Acero', min: 6 },
  { name: 'Atleta Constante', min: 16 },
  { name: 'Titán en Casa', min: 31 },
  { name: 'Bestia de Hipertrofia', min: 51 },
  { name: 'Élite Definido', min: 81 },
  { name: 'Leyenda IronTrack', min: 121 },
]

export function rankRange(i) {
  const next = RANKS[i + 1]
  return next ? `${RANKS[i].min} - ${next.min - 1}` : `+${RANKS[i].min - 1}`
}

/** Rango según entrenamientos completados */
export function computeRank(workouts) {
  let i = 0
  while (i + 1 < RANKS.length && workouts >= RANKS[i + 1].min) i++
  const cur = RANKS[i], next = RANKS[i + 1]
  return {
    index: i, level: i + 1, name: cur.name, workouts, max: !next,
    toNext: next ? next.min - workouts : 0, nextName: next?.name,
    pct: next ? ((workouts - cur.min) / (next.min - cur.min)) * 100 : 100,
  }
}

export function totalSets(sessions) {
  let n = 0
  for (const s of sessions) for (const sets of Object.values(s.entries)) n += sets.filter(isWork).length
  return n
}

/** Récords batidos en todo el historial, con la misma regla que el aviso de "NUEVO PR" */
export function countPRs(sessions) {
  const pool = {}
  let prs = 0
  for (const s of sessions) {
    for (const [id, sets] of Object.entries(s.entries)) {
      const before = pool[id]
      const today = []
      for (const x of sets.filter(isWork)) {
        if (before && beats([...before, ...today], x.kg, x.reps)) prs++
        today.push(x)
      }
      if (today.length) pool[id] = [...(before || []), ...today]
    }
  }
  return prs
}

/** Compara la última sesión de cada ejercicio con la anterior: peso, y a igual peso las reps o segundos */
export function trends(sessions, routine) {
  const out = []
  for (const ex of routine.flatMap((d) => d.exercises)) {
    const best = []
    for (const s of sessions) {
      const w = (s.entries[ex.id] || []).filter(isWork)
      if (!w.length) continue
      const kg = Math.max(...w.map((x) => num(x.kg)))
      const reps = Math.max(...w.filter((x) => num(x.kg) === kg).map((x) => num(x.reps)))
      if (kg || reps) best.push({ kg, reps, date: s.date })
    }
    if (best.length < 2) continue
    const [a, b] = best.slice(-2)
    const dk = b.kg - a.kg, dr = b.reps - a.reps
    out.push({ ex, prev: a, last: b, dk, dr, dir: Math.sign(dk || dr) })
  }
  return out.sort((x, y) => y.last.date.localeCompare(x.last.date))
}

/** Datos semanales: racha, días completados esta semana y semanas perfectas */
export function weekInfo(sessions, routine, weekMin) {
  const ids = new Set(routine.map((d) => d.id))
  const need = routine.length
  const byWeek = {}
  for (const s of sessions) {
    const k = weekStart(s.date)
    const w = (byWeek[k] ||= { count: 0, days: new Set() })
    w.count++
    if (ids.has(s.dayId)) w.days.add(s.dayId)
  }
  const thisKey = weekStart(new Date())
  const ok = (k) => (byWeek[k]?.count || 0) >= weekMin
  const d = new Date(thisKey + 'T00:00:00')
  if (!ok(dkey(d))) d.setDate(d.getDate() - 7) // la semana en curso todavía puede completarse
  let streak = 0
  while (ok(dkey(d))) { streak++; d.setDate(d.getDate() - 7) }
  const cur = byWeek[thisKey]
  return {
    streak, thisKey,
    thisCount: cur?.count || 0,
    thisDays: cur ? [...cur.days] : [],
    perfectNow: !!cur && need > 0 && cur.days.size >= need,
    perfectWeeks: Object.values(byWeek).filter((w) => need > 0 && w.days.size >= need).length,
  }
}

export const buzz = (ms = 15) => { try { navigator.vibrate?.(ms) } catch { /* sin vibración */ } }

export function celebrate(small = false) {
  const o = { colors: ['#62c48f', '#ff6a2b', '#f6f0e8', '#f5b83d'], disableForReducedMotion: true, zIndex: 200 }
  if (small) return confetti({ ...o, particleCount: 50, spread: 60, origin: { y: 0.7 } })
  confetti({ ...o, particleCount: 100, spread: 85, origin: { y: 0.6 } })
  setTimeout(() => {
    confetti({ ...o, particleCount: 55, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } })
    confetti({ ...o, particleCount: 55, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } })
  }, 250)
}

/** ¿Supera a las series de `pool`? Más peso, o más reps (o segundos) con el mismo peso */
function beats(pool, kg, reps) {
  const k = num(kg), r = num(reps)
  if (r <= 0) return null
  if (k > Math.max(...pool.map((x) => num(x.kg)))) return 'peso'
  const same = pool.filter((x) => num(x.kg) === k).map((x) => num(x.reps))
  return same.length && r > Math.max(...same) ? 'reps' : null
}

/**
 * ¿Esta serie supera mi mejor marca? `extra` = series ya completadas hoy en el mismo ejercicio.
 * Sin historial no hay PR.
 */
export function prCheck(sessions, exId, extra, kg, reps) {
  const hist = sessions.flatMap((s) => (s.entries[exId] || []).filter(isWork))
  return hist.length ? beats([...hist, ...extra.filter(isWork)], kg, reps) : null
}

/** Marca legible según el tipo de ejercicio: "40 s", "12 reps", "42.5 kg × 8" */
export function fmtMark(kg, reps, mode) {
  const k = num(kg), r = num(reps)
  if (mode === 'time') return `${r} s`
  const what = mode === 'cycle' ? `${r} ${r === 1 ? 'ciclo' : 'ciclos'}` : k ? `${r}` : `${r} reps`
  return k ? `${fmtKg(k)} kg × ${what}` : what
}

/**
 * Valores que se guardarán si el usuario no escribe nada (son los que se ven en gris):
 * la serie anterior de hoy, la misma serie de la última sesión o el objetivo.
 */
export function setDefaults(ex, sets, i, prev) {
  const t = parseTarget(ex.reps)
  if (t.mode === 'time') return { kg: '', reps: String(t.max) }
  const isW = (s) => s.tech === 'Calentamiento'
  const warm = isW(sets[i])
  const before = sets.slice(0, i).reverse().find((s) => s.done && isW(s) === warm)
  const wi = sets.slice(0, i).filter((s) => !isW(s)).length
  const ref = before || (warm ? null : prev?.[wi] || prev?.[prev.length - 1])
  return {
    kg: String(ref?.kg ?? ''),
    reps: t.mode === 'cycle' ? String(t.max) : String(ref?.reps || t.max || ''),
  }
}

export const fmtDuration = (ms) => {
  const m = Math.max(1, Math.round(ms / 60000))
  return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`
}

/** kcal estimadas: entrenamiento de fuerza ≈ 5 MET */
export const estimateKcal = (ms, bodyKg = 75) => Math.round(5 * 3.5 * bodyKg / 200 * (ms / 60000))

/** Mejor marca por ejercicio: { exId: { kg, reps, date } } */
export function bestRecords(sessions) {
  const out = {}
  for (const s of sessions) {
    for (const [id, sets] of Object.entries(s.entries)) {
      for (const x of sets.filter(isWork)) {
        const kg = num(x.kg), reps = num(x.reps)
        const cur = out[id]
        if (!cur || kg > cur.kg || (kg === cur.kg && reps > cur.reps)) out[id] = { kg, reps, date: s.date }
      }
    }
  }
  return out
}

/** Pitido suave (Web Audio). No usa elementos <audio>, así que no pausa tu música. */
export function tone(freq = 660, dur = 0.16, vol = 0.18) {
  try {
    unlockAudio()
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
    o.type = 'sine'; o.frequency.value = freq
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02)
  } catch { /* sin audio */ }
}

export const audioCtx = () => { unlockAudio(); return ctx }

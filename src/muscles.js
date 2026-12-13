import { isWork, num, weekStart } from './utils'

export const MUSCLES = {
  delt_front: { label: 'Hombros (deltoide anterior/lateral)', short: 'Hombros', view: 'front', goal: 10 },
  chest: { label: 'Pecho superior', short: 'Pecho', view: 'front', goal: 10 },
  biceps: { label: 'Bíceps', short: 'Bíceps', view: 'front', goal: 8 },
  forearms: { label: 'Antebrazos', short: 'Antebrazos', view: 'front', goal: 6 },
  abs: { label: 'Abdomen (recto abdominal)', short: 'Abdomen', view: 'front', goal: 10 },
  obliques: { label: 'Oblicuos', short: 'Oblicuos', view: 'front', goal: 6 },
  traps: { label: 'Trapecio', short: 'Trapecio', view: 'back', goal: 8 },
  delt_rear: { label: 'Deltoide posterior', short: 'Delt. posterior', view: 'back', goal: 8 },
  lats: { label: 'Dorsales (espalda alta y media)', short: 'Dorsales', view: 'back', goal: 12 },
  triceps: { label: 'Tríceps', short: 'Tríceps', view: 'back', goal: 10 },
  lower_back: { label: 'Zona lumbar', short: 'Lumbar', view: 'back', goal: 6 },
}
export const MUSCLE_IDS = Object.keys(MUSCLES)

const R = (re, p, s = []) => ({ re, p, s })
// El primer patrón que coincide gana (de lo más específico a lo más general)
const RULES = [
  R(/complejo|barbell complex/, ['lats', 'delt_front', 'lower_back'], ['traps', 'biceps', 'triceps', 'abs']),
  R(/remo al menton/, ['traps', 'delt_front'], ['biceps', 'delt_rear']),
  R(/remo.*cuello/, ['delt_rear', 'traps'], ['lats', 'biceps']),
  R(/remo/, ['lats'], ['traps', 'delt_rear', 'biceps', 'lower_back']),
  R(/encogimiento/, ['traps'], ['forearms']),
  R(/pajaro|posterior/, ['delt_rear'], ['traps']),
  R(/pullover/, ['lats'], ['chest', 'triceps']),
  R(/curl.*muneca/, ['forearms']),
  R(/prono|invertid/, ['forearms'], ['biceps']),
  R(/curl/, ['biceps'], ['forearms']),
  R(/fondos/, ['triceps'], ['chest', 'delt_front']),
  R(/rompecraneos|frances/, ['triceps']),
  R(/press cerrado/, ['triceps'], ['chest', 'delt_front']),
  R(/press (militar|frontal)|elevaciones frontales/, ['delt_front'], ['triceps', 'traps']),
  R(/press|flexion/, ['chest'], ['delt_front', 'triceps']),
  R(/giros|ruso/, ['obliques'], ['abs']),
  R(/plancha/, ['abs'], ['obliques', 'lower_back', 'delt_front']),
  R(/piernas|tijeras|v-ups|abdominales|crunch/, ['abs'], ['obliques']),
]
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Músculos trabajados por un ejercicio (inferidos por su nombre, también para los que añadas tú) */
export function musclesFor(ex) {
  const n = norm(ex.name || '')
  const r = RULES.find((x) => x.re.test(n))
  return r ? { primary: r.p, secondary: r.s } : { primary: [], secondary: [] }
}

export function dayMuscles(day) {
  const out = {}
  for (const ex of day.exercises) {
    const m = musclesFor(ex)
    m.secondary.forEach((id) => { if (!out[id]) out[id] = 'secondary' })
    m.primary.forEach((id) => { out[id] = 'primary' })
  }
  return out
}

/** Series ponderadas de esta semana por músculo (principal = 1, secundario = 0.5) */
export function weekMuscleLoad(sessions, routine) {
  const wk = weekStart(new Date())
  const exs = Object.fromEntries(routine.flatMap((d) => d.exercises).map((e) => [e.id, e]))
  const load = {}
  for (const s of sessions) {
    if (weekStart(s.date) !== wk) continue
    for (const [id, sets] of Object.entries(s.entries)) {
      const ex = exs[id]
      if (!ex) continue
      const n = sets.filter(isWork).length
      const m = musclesFor(ex)
      m.primary.forEach((k) => { load[k] = (load[k] || 0) + n })
      m.secondary.forEach((k) => { load[k] = (load[k] || 0) + n * 0.5 })
    }
  }
  return load
}

export function exerciseRecord(sessions, exId) {
  let best = 0
  for (const s of sessions) for (const x of s.entries[exId] || []) if (isWork(x)) best = Math.max(best, num(x.kg))
  return best
}

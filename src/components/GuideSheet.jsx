import { motion } from 'framer-motion'
import { AlertTriangle, ListOrdered, Ruler, StickyNote, Target, X } from 'lucide-react'
import BodyMap from './BodyMap'
import { Badge } from '../ui'
import { GUIDES } from '../guides'
import { MUSCLES, MUSCLE_IDS, musclesFor } from '../muscles'

// Ilustraciones opcionales: colócalas en src/assets/exercises/<id>.webp (p. ej. d1e1.webp)
const IMGS = import.meta.glob('../assets/exercises/*.{webp,png,jpg,jpeg}', { eager: true, query: '?url', import: 'default' })
const imgFor = (id) => Object.entries(IMGS).find(([k]) => new RegExp(`/${id}\\.(webp|png|jpe?g)$`).test(k))?.[1]

const Section = ({ icon: Icon, title, color = 'text-neon', children, i = 0 }) => (
  <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} className="mt-5">
    <h3 className={`mb-2 flex items-center gap-2 text-sm font-black uppercase tracking-wider ${color}`}><Icon size={17} />{title}</h3>
    {children}
  </motion.section>
)

export default function GuideSheet({ ex, onClose }) {
  const guide = GUIDES[ex.id]
  const m = musclesFor(ex)
  const states = Object.fromEntries(MUSCLE_IDS.map((id) => [id, { kind: m.primary.includes(id) ? 'primary' : m.secondary.includes(id) ? 'secondary' : 'none' }]))
  const img = imgFor(ex.id)
  const hasMuscles = m.primary.length + m.secondary.length > 0

  return (
    <div>
      <div className="mb-1 flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-fire">Cómo hacerlo</div>
          <h2 className="text-xl font-black leading-snug">{ex.name}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge className="bg-fire/15 text-fire">{ex.bench}</Badge>
            <Badge className="bg-neon/15 text-neon">{ex.sets} × {ex.reps}</Badge>
          </div>
        </div>
        <button onClick={onClose} aria-label="Cerrar" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-card2 active:scale-95"><X /></button>
      </div>

      {img && <motion.img initial={{ opacity: 0 }} animate={{ opacity: 1 }} src={img} alt={ex.name} className="mt-4 w-full rounded-2xl border border-line bg-black" />}

      {guide ? (
        <>
          <Section i={0} icon={Ruler} title="1 · Posición inicial y ajuste">
            <p className="rounded-xl bg-bg p-3 text-[15px] leading-relaxed text-zinc-200">{guide.setup}</p>
          </Section>

          <Section i={1} icon={ListOrdered} title="2 · Ejecución paso a paso">
            <ol className="space-y-2">
              {guide.steps.map((s, i) => (
                <li key={i} className="flex gap-3 rounded-xl bg-bg p-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neon text-sm font-black text-black">{i + 1}</span>
                  <span className="text-[15px] leading-relaxed text-zinc-200">{s}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section i={2} icon={AlertTriangle} color="text-fire" title="3 · Errores que debes evitar">
            <ul className="space-y-2">
              {guide.mistakes.map((s, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-fire/30 bg-fire/10 p-3 text-[15px] leading-relaxed text-zinc-100">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0 text-fire" />{s}
                </li>
              ))}
            </ul>
          </Section>
        </>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-line bg-bg p-4 text-center text-sm text-zinc-400">
          Este ejercicio aún no tiene guía paso a paso.
          {!ex.note && <> Toca <b className="text-zinc-200">Editar</b> en el día para añadir tu propia nota de técnica.</>}
        </div>
      )}

      {ex.note && (
        <Section i={3} icon={StickyNote} color="text-yellow-300" title="Tu nota de técnica">
          <p className="whitespace-pre-line rounded-xl border border-yellow-400/30 bg-yellow-400/10 p-3 text-[15px] leading-relaxed text-zinc-100">{ex.note}</p>
        </Section>
      )}

      {hasMuscles && (
        <Section i={4} icon={Target} title={`${guide ? '4' : '·'} Músculos trabajados`}>
          <div className="rounded-xl bg-bg p-3">
            <div className="flex justify-center gap-3">
              {['front', 'back'].map((v) => (
                <div key={v} className="flex flex-col items-center">
                  <BodyMap view={v} states={states} width={118} />
                  <span className="mt-1 text-[10px] font-black uppercase tracking-[0.25em] text-zinc-500">{v === 'front' ? 'Frente' : 'Espalda'}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {m.primary.map((id) => <Badge key={id} className="bg-neon text-black">{MUSCLES[id].short}</Badge>)}
              {m.secondary.map((id) => <Badge key={id} className="bg-neon/20 text-neon">{MUSCLES[id].short}</Badge>)}
            </div>
            <div className="mt-2 flex justify-center gap-4 text-[11px] text-zinc-500">
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-neon" />Principal</span>
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: 'rgba(34,197,94,.42)' }} />Secundario</span>
            </div>
          </div>
        </Section>
      )}
    </div>
  )
}

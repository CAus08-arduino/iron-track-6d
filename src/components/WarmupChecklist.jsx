import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Flame } from 'lucide-react'
import { Card, cn } from '../ui'

const ITEMS = [
  ['Círculos de hombros y brazos', '30 s'],
  ['Rotación de muñecas y codos', '30 s'],
  ['Jumping jacks o cuerda', '45 s'],
  ['Flexiones lentas o puente de glúteo', '10 reps'],
  ['Barra vacía: 1 serie ligera del primer ejercicio', '12 reps'],
]

export default function WarmupChecklist({ checked = [], onToggle }) {
  const [open, setOpen] = useState(false)
  const done = ITEMS.filter((_, i) => checked[i]).length
  return (
    <Card data-noswipe className={cn('overflow-hidden', done === ITEMS.length && 'border-neon/50')}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-14 w-full items-center gap-3 px-3 text-left">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-yellow-400/15 text-yellow-400"><Flame size={22} /></span>
        <span className="flex-1">
          <span className="block text-sm font-bold">Calentamiento, 3 min</span>
          <span className="text-xs text-zinc-400">{done === ITEMS.length ? 'Listo' : `${done} de ${ITEMS.length}`}</span>
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}><ChevronDown size={20} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-2 overflow-hidden px-4 pb-4">
            {ITEMS.map(([t, d], i) => (
              <li key={t}>
                <button onClick={() => onToggle(i)} aria-pressed={!!checked[i]}
                  className={cn('flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left active:scale-[.98]', checked[i] ? 'bg-neon/10' : 'bg-card2/60')}>
                  <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2', checked[i] ? 'border-neon bg-neon text-black' : 'border-zinc-600')}>
                    {checked[i] && <Check size={16} strokeWidth={4} />}
                  </span>
                  <span className={cn('flex-1 text-sm', checked[i] && 'text-zinc-400 line-through')}>{t}</span>
                  <span className="text-xs font-bold text-yellow-400">{d}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </Card>
  )
}

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBack } from './back'

export const cn = (...a) => a.filter(Boolean).join(' ')

/** Tarjeta estilo shadcn: borde sutil + sombra suave */
export function Card({ className, ...p }) {
  return <div className={cn('rounded-2xl border border-line bg-card shadow-lg shadow-black/30', className)} {...p} />
}

const variants = {
  default: 'bg-neon text-black hover:bg-green-400',
  fire: 'bg-fire text-black',
  secondary: 'bg-card2 text-zinc-100',
  outline: 'border border-line bg-transparent text-zinc-200',
  destructive: 'bg-red-950 text-red-400',
}
export function Button({ variant = 'default', className, ...p }) {
  return (
    <motion.button whileTap={{ scale: 0.96 }}
      className={cn('inline-flex h-14 items-center justify-center gap-2 rounded-xl px-4 font-bold transition-colors disabled:opacity-40', variants[variant], className)} {...p} />
  )
}

export function Badge({ className, ...p }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold', className)} {...p} />
}

/** Hoja inferior animada. Se renderiza siempre; `open` controla la entrada/salida */
export function Sheet({ open, onClose, children }) {
  useBack(open, onClose)
  // La página de detrás no se desplaza mientras hay una hoja abierta
  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [open])
  return (
    <AnimatePresence>
      {open && (
        <motion.div data-noswipe role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-end bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="safe-b mx-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border-t border-line bg-card p-5 shadow-2xl"
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }} onClick={(e) => e.stopPropagation()}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

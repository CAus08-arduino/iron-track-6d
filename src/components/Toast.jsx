import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trophy } from 'lucide-react'

export default function Toast({ msg, onClose }) {
  useEffect(() => { if (!msg) return; const t = setTimeout(onClose, 3200); return () => clearTimeout(t) }, [msg, onClose])
  return (
    <AnimatePresence>
      {msg && (
        <motion.div key={msg} initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -60, opacity: 0 }}
          className="safe-t fixed left-0 right-0 top-0 z-[65] px-3 pt-3" onClick={onClose}>
          <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-yellow-400/50 bg-card p-3 shadow-2xl shadow-black/60">
            <Trophy className="shrink-0 text-yellow-400" />
            <span className="text-sm font-bold">{msg}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

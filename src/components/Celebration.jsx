import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Trophy } from 'lucide-react'
import RankArt from './RankArt'
import { Button } from '../ui'
import { celebrate } from '../utils'

export default function Celebration({ info, onClose }) {
  useEffect(() => { if (info) celebrate() }, [info])
  return (
    <AnimatePresence>
      {info && (
        <motion.div className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="w-full max-w-sm rounded-3xl border border-neon/40 bg-card p-6 text-center shadow-2xl shadow-neon/20"
            initial={{ scale: 0.6, y: 40, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: 'spring', damping: 14, stiffness: 220 }} onClick={(e) => e.stopPropagation()}>
            <div className="text-sm font-black uppercase tracking-widest text-fire">{info.title}</div>
            <motion.div className="my-2 flex justify-center" initial={{ rotate: -6, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.15, type: 'spring' }}>
              {info.kind === 'rank' ? <RankArt level={info.level} size={240} className="h-auto w-60 shadow-xl shadow-neon/20 ring-1 ring-neon/40" /> : <Trophy size={110} className="text-yellow-400" />}
            </motion.div>
            <div className="text-3xl font-black leading-tight">{info.subtitle}</div>
            {info.extra && <p className="mt-2 text-sm font-semibold text-neon">{info.extra}</p>}
            <Button className="mt-5 w-full" onClick={onClose}>¡A seguir!</Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

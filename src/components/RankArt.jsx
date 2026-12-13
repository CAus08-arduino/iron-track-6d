import { RANK_ART, RANK_BADGE } from '../ranks'

/** Atleta + insignia del rango (variant 'full') o solo la insignia ('badge') */
export default function RankArt({ level = 1, variant = 'full', size = 160, className = '', locked = false }) {
  const src = (variant === 'badge' ? RANK_BADGE : RANK_ART)[level - 1]
  return (
    <img src={src} width={size} height={size} alt={`Rango ${level}`} draggable={false}
      className={`block rounded-2xl bg-black object-cover ${locked ? 'opacity-30 grayscale' : ''} ${className}`} />
  )
}

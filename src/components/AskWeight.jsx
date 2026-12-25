// Referencia fija: solo se desplaza al aparecer, no en cada cambio
const show = (el) => el?.scrollIntoView({ block: 'center', behavior: 'smooth' })

export default function AskWeight({ onBar, onNone }) {
  return (
    <div role="alert" ref={show} className="mt-3 rounded-xl border border-fire/60 bg-fire/10 p-3">
      <p className="text-sm"><b>Falta el peso.</b> Apúntalo arriba o arma la barra; así cuenta para tus récords.</p>
      <div className="mt-2.5 flex gap-2">
        <button onClick={onBar} className="h-11 flex-1 rounded-xl bg-fire text-sm font-black text-black active:scale-95">Armar barra</button>
        <button onClick={onNone} className="h-11 flex-1 rounded-xl bg-card2 text-sm font-bold active:scale-95">Va sin peso</button>
      </div>
    </div>
  )
}

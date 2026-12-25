import { useEffect, useState } from 'react'
import { useBack } from './back'

let open = null
/** Sustituto de confirm(): devuelve una promesa<boolean> */
export const askConfirm = (message, { confirmText = 'Aceptar', danger = false } = {}) =>
  new Promise((resolve) => (open ? open({ message, confirmText, danger, resolve, cancel: true }) : resolve(false)))
/** Sustituto de alert() */
export const notify = (message) =>
  new Promise((resolve) => (open ? open({ message, confirmText: 'Entendido', resolve, cancel: false }) : resolve()))

export function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { open = setD; return () => { open = null } }, [])
  const close = (v) => { d?.resolve(v); setD(null) }
  useBack(!!d, () => close(false))
  if (!d) return null
  return (
    <div role="alertdialog" aria-modal="true" className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-5" onClick={() => close(false)}>
      <div className="pop w-full max-w-sm rounded-2xl border border-line bg-card p-5" onClick={(e) => e.stopPropagation()}>
        <p className="text-base leading-relaxed">{d.message}</p>
        <div className="mt-5 flex gap-3">
          {d.cancel && <button onClick={() => close(false)} className="h-14 flex-1 rounded-xl bg-card2 font-bold active:scale-95">Cancelar</button>}
          <button autoFocus onClick={() => close(true)}
            className={`h-14 flex-1 rounded-xl font-black active:scale-95 ${d.danger ? 'bg-red-600 text-white' : 'bg-neon text-black'}`}>{d.confirmText}</button>
        </div>
      </div>
    </div>
  )
}

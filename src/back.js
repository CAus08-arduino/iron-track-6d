import { useEffect, useRef } from 'react'

// Botón "atrás" de Android: cierra lo último que se abrió en vez de salir de la app.
const stack = []
let surplus = 0 // entradas del historial que sobran porque se cerró desde la pantalla
let ignore = false
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (ignore) { ignore = false; return }
    stack.pop()?.close()
  })
}
function drop() {
  surplus++
  setTimeout(() => {
    if (!surplus) return
    const n = surplus
    surplus = 0; ignore = true
    history.go(-n)
  }, 60)
}

export function useBack(open, onClose) {
  const cb = useRef(onClose)
  useEffect(() => { cb.current = onClose })
  useEffect(() => {
    if (!open) return
    const entry = { close: () => cb.current?.() }
    if (surplus) surplus-- // se reutiliza la entrada que se iba a quitar
    else try { history.pushState({ irontrack: true }, '') } catch { return }
    stack.push(entry)
    return () => {
      const i = stack.indexOf(entry)
      if (i < 0) return // ya se cerró con el botón atrás
      stack.splice(i, 1)
      drop()
    }
  }, [open])
}

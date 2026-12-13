import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      const had = !!navigator.serviceWorker.controller
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      // Nueva versión instalada y activa -> avisar para recargar
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) window.dispatchEvent(new Event('app-update')) })
      const check = () => reg.update().catch(() => {})
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check() })
      setInterval(check, 30 * 60 * 1000)
    } catch { /* sin service worker */ }
  })
}

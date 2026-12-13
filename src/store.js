import { useEffect, useState } from 'react'
import { DEFAULT_ROUTINE, DEFAULT_SETTINGS } from './data'

const KEY = 'irontrack6d:v1'

export const defaultState = () => ({
  routine: structuredClone(DEFAULT_ROUTINE),
  sessions: [],
  drafts: {},
  achievements: [],
  body: [],
  settings: { ...DEFAULT_SETTINGS },
})

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    if (raw && Array.isArray(raw.routine)) {
      const d = defaultState()
      return { ...d, ...raw, settings: { ...d.settings, ...(raw.settings || {}) } }
    }
  } catch { /* datos corruptos: se parte de cero */ }
  return defaultState()
}

export function useStore() {
  const [state, setState] = useState(load)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* cuota llena */ }
  }, [state])
  return [state, setState]
}

export function validateBackup(obj) {
  const data = obj && obj.data ? obj.data : obj
  if (!data || !Array.isArray(data.routine) || !Array.isArray(data.sessions)) return null
  const d = defaultState()
  return { ...d, ...data, drafts: data.drafts || {}, achievements: data.achievements || [], body: data.body || [], settings: { ...d.settings, ...(data.settings || {}) } }
}

'use client'

import { useEffect, useState } from 'react'

// useState that survives reloads via localStorage. Falls back silently when storage is blocked.
export function usePersistentState(key, initial) {
  const [value, setValue] = useState(initial)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(key)
      if (stored !== null) setValue(JSON.parse(stored))
    } catch {}
    setReady(true)
  }, [key])

  useEffect(() => {
    if (!ready) return
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  }, [key, value, ready])

  return [value, setValue]
}

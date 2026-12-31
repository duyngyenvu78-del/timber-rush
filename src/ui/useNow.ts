import { useEffect, useState } from 'react'

/** The wall clock, refreshed every second, for countdowns. */
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

export function clock(ms: number) {
  const s = Math.ceil(ms / 1000)
  return [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join(':')
}

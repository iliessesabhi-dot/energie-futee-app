import { useEffect, useRef, useState } from 'react'

/** Charge des données au montage (et quand `key` change) ; reload() relance après une modification. */
export function useLoad<T>(fn: () => Promise<T>, key = '') {
  const [data, setData] = useState<T | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const fnRef = useRef(fn)
  useEffect(() => {
    fnRef.current = fn
  })
  useEffect(() => {
    let alive = true
    fnRef.current().then(
      (d) => {
        if (alive) {
          setData(d)
          setError(null)
        }
      },
      (e: Error) => {
        if (alive) setError(e.message)
      },
    )
    return () => {
      alive = false
    }
  }, [key, tick])
  return { data, error, reload: () => setTick((t) => t + 1) }
}

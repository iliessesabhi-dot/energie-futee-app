import { useEffect, useState } from 'react'

export type Load<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T }

/**
 * Charge une donnée chaque fois que `key` change. Tant que le résultat de la clé courante
 * n'est pas arrivé, renvoie « loading » (un ancien résultat n'est jamais affiché pour de nouveaux filtres).
 * `run` doit dépendre seulement de ce que résume `key`.
 */
export function useAsync<T>(key: string | null, run: () => Promise<T>): Load<T> {
  const [result, setResult] = useState<{ key: string; load: Load<T> } | null>(null)

  useEffect(() => {
    if (key === null) return
    let alive = true
    run()
      .then((data) => alive && setResult({ key, load: { status: 'ready', data } }))
      .catch(
        (e: unknown) =>
          alive && setResult({ key, load: { status: 'error', message: e instanceof Error ? e.message : String(e) } }),
      )
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clé résume les entrées de `run`
  }, [key])

  return result && result.key === key ? result.load : { status: 'loading' }
}

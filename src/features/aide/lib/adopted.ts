// Gestes adoptés (écran Écogestes) : cases « Je le fais », gardées sur le téléphone, jamais envoyées.
import { useSyncExternalStore } from 'react'
import { storage } from '../../../lib/storage'

/** Relit la liste stockée en ignorant tout ce qui n'est pas un texte (données abîmées, ancienne version). */
export function parseAdopted(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return [...new Set(raw.filter((v): v is string => typeof v === 'string' && v.length > 0))]
}

export function toggleId(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}

const listeners = new Set<() => void>()
let cache: string[] | null = null

function read(): string[] {
  cache ??= parseAdopted(storage.getJson<unknown>('ecoAdopted', []))
  return cache
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.endsWith('ecoAdopted')) {
      cache = null
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function useAdoptedTips() {
  const adopted = useSyncExternalStore(subscribe, read, read)
  return {
    adopted,
    isAdopted: (id: string) => adopted.includes(id),
    toggle: (id: string) => {
      const next = toggleId(read(), id)
      cache = next
      storage.setJson('ecoAdopted', next)
      listeners.forEach((l) => l())
    },
  }
}

/** Vide le cache (tests). */
export function resetAdoptedCacheForTests() {
  cache = null
}

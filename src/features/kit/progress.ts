// Progression « posé chez moi » : logique pure (testée) et petit magasin local.
// Stockée sur le téléphone (clé kitProgress), jamais envoyée au serveur.
import { useSyncExternalStore } from 'react'
import { storage } from '../../lib/storage'
import { trackEvent } from '../../lib/track'
import { EQUIPMENT_IDS, HOUSING_SIZES, type EquipmentId, type HousingSize, type KitProgress } from '../../types/domain'

const isEquipmentId = (v: string): v is EquipmentId => (EQUIPMENT_IDS as readonly string[]).includes(v)
export const isHousing = (v: unknown): v is HousingSize =>
  typeof v === 'string' && (HOUSING_SIZES as readonly string[]).includes(v)

/** Relit une progression stockée en ignorant tout ce qui est inattendu (ancienne version, données abîmées). */
export function parseProgress(raw: unknown): KitProgress {
  const out: KitProgress = {}
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isEquipmentId(id) || !v || typeof v !== 'object') continue
    const { installed, at } = v as { installed?: unknown; at?: unknown }
    if (typeof installed !== 'boolean') continue
    out[id] = { installed, at: typeof at === 'string' ? at : '' }
  }
  return out
}

/** Jour seulement (AAAA-MM-JJ) : pas besoin de l'heure. */
const day = (d: Date) => d.toISOString().slice(0, 10)

export function setInstalled(p: KitProgress, id: EquipmentId, installed: boolean, now = new Date()): KitProgress {
  return { ...p, [id]: { installed, at: day(now) } }
}

/** Équipements posés, dans l'ordre du kit. */
export function installedIds(p: KitProgress): EquipmentId[] {
  return EQUIPMENT_IDS.filter((id) => p[id]?.installed)
}

/** Les 7 équipements sont posés (écran « Bravo »). */
export function isComplete(p: KitProgress): boolean {
  return EQUIPMENT_IDS.every((id) => p[id]?.installed)
}

// ---------------------------------------------------------------- Magasin local
const listeners = new Set<() => void>()
let cache: KitProgress | null = null

function read(): KitProgress {
  cache ??= parseProgress(storage.getJson<unknown>('kitProgress', {}))
  return cache
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  // Un autre onglet a changé la progression
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.endsWith('kitProgress')) {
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

export function writeProgress(next: KitProgress) {
  cache = next
  storage.setJson('kitProgress', next)
  listeners.forEach((l) => l())
}

/** Tout recommencer : efface le logement, le chauffage et les équipements cochés (la langue et le partenaire restent). */
export function resetKit() {
  storage.remove('housing')
  storage.remove('heating')
  storage.remove('kitProgress')
  cache = {}
  listeners.forEach((l) => l())
}

/** Vide le cache (tests). */
export function resetProgressCache() {
  cache = null
}

/**
 * Pose ou retire un équipement. Ne compte (installed / uninstalled) et n'écrit que si la valeur change.
 * Renvoie true si ce changement amène à 7 sur 7 (l'appelant ouvre alors l'écran Bravo).
 */
function apply(id: EquipmentId, value: boolean): boolean {
  const before = read()
  if (!!before[id]?.installed === value) return false
  const next = setInstalled(before, id, value)
  writeProgress(next)
  trackEvent(value ? 'installed' : 'uninstalled', { equipment: id })
  return value && isComplete(next)
}

export function useKitProgress() {
  const progress = useSyncExternalStore(subscribe, read, read)
  return {
    progress,
    installed: installedIds(progress),
    isInstalled: (id: EquipmentId) => !!progress[id]?.installed,
    set: apply,
    toggle: (id: EquipmentId) => apply(id, !read()[id]?.installed),
  }
}

/** Taille du logement choisie à l'accueil (null si pas encore choisie). */
export function readHousing(): HousingSize | null {
  const v = storage.get('housing')
  return isHousing(v) ? v : null
}

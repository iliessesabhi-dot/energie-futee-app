import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { estimateSavings } from '../../lib/content'
import { EQUIPMENT_IDS, type KitProgress } from '../../types/domain'
import {
  installedIds,
  isComplete,
  isHousing,
  parseProgress,
  resetProgressCache,
  setInstalled,
  useKitProgress,
} from './progress'

const trackEvent = vi.hoisted(() => vi.fn())
vi.mock('../../lib/track', () => ({ trackEvent }))

const all = (): KitProgress => Object.fromEntries(EQUIPMENT_IDS.map((id) => [id, { installed: true, at: '' }]))

describe('progression du kit', () => {
  it('ignore les données abîmées ou inconnues', () => {
    expect(parseProgress(null)).toEqual({})
    expect(parseProgress('oops')).toEqual({})
    expect(parseProgress([1, 2])).toEqual({})
    expect(
      parseProgress({
        ampoule: { installed: true, at: '2026-12-09' },
        inconnu: { installed: true },
        robinet: { installed: 'oui' },
        joint: { installed: false },
      }),
    ).toEqual({ ampoule: { installed: true, at: '2026-12-09' }, joint: { installed: false, at: '' } })
  })

  it('coche et décoche en gardant le jour seulement', () => {
    const now = new Date('2026-12-09T18:42:00Z')
    const p1 = setInstalled({}, 'sablier', true, now)
    expect(p1.sablier).toEqual({ installed: true, at: '2026-12-09' })
    const p2 = setInstalled(p1, 'ampoule', true, now)
    expect(installedIds(p2)).toEqual(['ampoule', 'sablier'])
    expect(installedIds(setInstalled(p2, 'sablier', false, now))).toEqual(['ampoule'])
  })

  it('reconnaît les tailles de logement', () => {
    expect(isHousing('t1')).toBe(true)
    expect(isHousing('t5')).toBe(false)
    expect(isHousing(null)).toBe(false)
  })

  it("additionne l'économie des équipements posés selon le logement", () => {
    expect(estimateSavings([], 't1')).toBe(0)
    expect(estimateSavings(['ampoule', 'coupe-veille'], 't2_t3')).toBe(9 + 35)
    expect(estimateSavings(['ampoule', 'coupe-veille'], 't4_plus')).toBe(12 + 46)
  })
})

describe('7 sur 7', () => {
  it('isComplete : les 7 posés, pas moins', () => {
    expect(isComplete({})).toBe(false)
    expect(isComplete(all())).toBe(true)
    expect(isComplete({ ...all(), joint: { installed: false, at: '' } })).toBe(false)
  })
})

describe('compteurs de la progression', () => {
  beforeEach(() => {
    localStorage.clear()
    resetProgressCache()
    trackEvent.mockReset()
  })

  it("n'envoie qu'un événement si on coche deux fois la même case", () => {
    const { result } = renderHook(() => useKitProgress())
    act(() => void result.current.set('ampoule', true))
    act(() => void result.current.set('ampoule', true))
    expect(trackEvent).toHaveBeenCalledTimes(1)
    expect(trackEvent).toHaveBeenCalledWith('installed', { equipment: 'ampoule' })
  })

  it('décocher envoie uninstalled ; décocher une case vide, rien', () => {
    const { result } = renderHook(() => useKitProgress())
    act(() => void result.current.set('robinet', false))
    expect(trackEvent).not.toHaveBeenCalled()
    act(() => void result.current.toggle('robinet'))
    act(() => void result.current.toggle('robinet'))
    expect(trackEvent.mock.calls).toEqual([
      ['installed', { equipment: 'robinet' }],
      ['uninstalled', { equipment: 'robinet' }],
    ])
  })

  it('renvoie true quand le changement amène à 7 sur 7, à chaque passage', () => {
    const { result } = renderHook(() => useKitProgress())
    const last = EQUIPMENT_IDS[EQUIPMENT_IDS.length - 1]
    const others = EQUIPMENT_IDS.slice(0, -1)
    for (const id of others) act(() => void result.current.set(id, true))
    let done = false
    act(() => {
      done = result.current.set(last, true)
    })
    expect(done).toBe(true)
    act(() => {
      done = result.current.set(last, true)
    })
    expect(done).toBe(false)
    act(() => void result.current.set(last, false))
    act(() => {
      done = result.current.toggle(last)
    })
    expect(done).toBe(true)
  })
})

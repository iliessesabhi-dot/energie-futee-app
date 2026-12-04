import { describe, expect, it } from 'vitest'
import { estimateSavings } from '../../lib/content'
import { installedIds, isHousing, parseProgress, setInstalled } from './progress'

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

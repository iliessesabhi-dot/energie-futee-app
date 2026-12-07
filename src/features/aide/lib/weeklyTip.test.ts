import { describe, expect, it } from 'vitest'
import { ecogestes } from '../../../lib/content'
import { EQUIPMENT_IDS, type EcoTip } from '../../../types/domain'
import { pickWeeklyTip, seasonOf, weekIndex } from './weeklyTip'

const tip = (id: string, extra: Partial<EcoTip> = {}): EcoTip => ({ id, icon: 'bulb', text: { fr: id }, ...extra })
const tips = ecogestes.tips

describe('seasonOf', () => {
  it('mai à septembre = été, sinon hiver', () => {
    expect(seasonOf(new Date(2026, 4, 1))).toBe('summer')
    expect(seasonOf(new Date(2026, 8, 30))).toBe('summer')
    expect(seasonOf(new Date(2026, 9, 1))).toBe('winter')
    expect(seasonOf(new Date(2026, 3, 30))).toBe('winter')
    expect(seasonOf(new Date(2026, 11, 7))).toBe('winter')
  })
})

describe('weekIndex', () => {
  it('compte les semaines (lundi) depuis le lundi 5 janvier 1970', () => {
    expect(weekIndex(new Date(1970, 0, 5))).toBe(0)
    expect(weekIndex(new Date(1970, 0, 11, 23, 59))).toBe(0)
    expect(weekIndex(new Date(1970, 0, 12))).toBe(1)
  })
  it('change le lundi, pas le dimanche', () => {
    expect(weekIndex(new Date(2026, 11, 6))).toBe(weekIndex(new Date(2026, 11, 1)))
    expect(weekIndex(new Date(2026, 11, 7))).toBe(weekIndex(new Date(2026, 11, 6)) + 1)
  })
})

describe('pickWeeklyTip', () => {
  const none = { installed: [], heating: null }
  it('en juillet, jamais de geste d’hiver', () => {
    for (let d = 1; d <= 31; d += 7) {
      const t = pickWeeklyTip(tips, { date: new Date(2026, 6, d), installed: [...EQUIPMENT_IDS], heating: null })
      expect(t.season).not.toBe('winter')
    }
  })
  it('geste lié à un équipement seulement si posé', () => {
    for (let w = 0; w < 60; w++) {
      const date = new Date(2026, 0, 5 + 7 * w)
      expect(pickWeeklyTip(tips, { date, ...none }).equipment).toBeUndefined()
    }
    const seen = new Set<string>()
    for (let w = 0; w < 60; w++) {
      const date = new Date(2026, 0, 5 + 7 * w)
      seen.add(pickWeeklyTip(tips, { date, installed: ['sablier'], heating: null }).id)
    }
    expect(seen.has('sablier')).toBe(true)
    expect(seen.has('thermometre')).toBe(false)
  })
  it('en chauffage collectif, jamais « nuit »', () => {
    const seen = new Set<string>()
    for (let w = 0; w < 60; w++) {
      const date = new Date(2026, 0, 5 + 7 * w)
      seen.add(pickWeeklyTip(tips, { date, installed: [], heating: 'collective' }).id)
    }
    expect(seen.has('nuit')).toBe(false)
  })
  it('même semaine = même geste, semaine suivante = geste suivant', () => {
    const list = [tip('a'), tip('b'), tip('c')]
    const ctx = (date: Date) => ({ date, ...none })
    const mon = new Date(2026, 11, 7)
    const a = pickWeeklyTip(list, ctx(mon))
    expect(pickWeeklyTip(list, ctx(new Date(2026, 11, 13)))).toBe(a)
    const next = pickWeeklyTip(list, ctx(new Date(2026, 11, 14)))
    expect(next).toBe(list[(list.indexOf(a) + 1) % 3])
  })
  it('repli sur le premier geste si rien n’est éligible', () => {
    const list = [tip('x', { equipment: 'sablier' })]
    expect(pickWeeklyTip(list, { date: new Date(2026, 11, 7), ...none })).toBe(list[0])
  })
})

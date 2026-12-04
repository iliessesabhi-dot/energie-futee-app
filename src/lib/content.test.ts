// Vérifie que les contenus respectent le format du lot 0. Lancé en CI : un contenu cassé bloque la PR.
import { describe, expect, it } from 'vitest'
import { EQUIPMENT_IDS, HOUSING_SIZES, LANGS } from '../types/domain'
import { ecogestes, economies, equipements, faq } from './content'

const isI18n = (t: unknown) =>
  !!t &&
  typeof t === 'object' &&
  typeof (t as Record<string, unknown>).fr === 'string' &&
  ((t as Record<string, string>).fr ?? '').trim().length > 0 &&
  Object.keys(t).every((k) => (LANGS as readonly string[]).includes(k))

describe('equipements.json', () => {
  it('contient les 7 équipements, dans l’ordre, chacun une fois', () => {
    expect(equipements.map((e) => e.id)).toEqual([...EQUIPMENT_IDS])
    expect(equipements.map((e) => e.order)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
  it.each(equipements.map((e) => [e.id, e] as const))('%s : textes traduits, 3 étapes, image', (_id, e) => {
    for (const t of [e.title, e.specs, e.notice.text, e.gain, e.imageAlt]) expect(isI18n(t)).toBe(true)
    expect(e.steps).toHaveLength(3)
    for (const s of e.steps) expect(isI18n(s.text)).toBe(true)
    expect(e.image).toMatch(/^\/img\/[a-z0-9-]+\.(webp|png|jpg|svg)$/)
    for (const id of e.faqNodeIds) expect(faq.nodes.some((n) => n.id === id)).toBe(true)
  })
})

describe('faq.json', () => {
  const ids = new Set(faq.nodes.map((n) => n.id))
  it('ids uniques et au bon format (compteur faq_views)', () => {
    expect(ids.size).toBe(faq.nodes.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9][a-z0-9_.-]{0,63}$/)
  })
  it('toutes les branches mènent à un nœud existant', () => {
    for (const e of faq.entries) expect(ids.has(e.start)).toBe(true)
    for (const n of faq.nodes) if (n.kind === 'question') for (const c of n.choices) expect(ids.has(c.next)).toBe(true)
  })
  it('textes traduits', () => {
    for (const n of faq.nodes) {
      if (n.kind === 'question') {
        expect(isI18n(n.text)).toBe(true)
        for (const c of n.choices) expect(isI18n(c.label)).toBe(true)
      } else {
        expect(isI18n(n.title)).toBe(true)
        expect(isI18n(n.text)).toBe(true)
      }
    }
  })
})

describe('economies.json', () => {
  it('un montant par équipement et par logement', () => {
    for (const id of EQUIPMENT_IDS)
      for (const h of HOUSING_SIZES) expect(economies.perEquipment[id][h]).toBeGreaterThanOrEqual(0)
  })
})

describe('ecogestes.json', () => {
  it('aides avec lien https', () => {
    expect(ecogestes.aids.length).toBeGreaterThan(0)
    for (const a of ecogestes.aids) {
      expect(isI18n(a.title)).toBe(true)
      expect(a.url).toMatch(/^https:\/\//)
    }
  })
})

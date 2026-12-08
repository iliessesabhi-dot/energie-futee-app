// Vérifie que les contenus respectent le format du lot 0. Lancé en CI : un contenu cassé bloque la PR.
import { describe, expect, it } from 'vitest'
import { EQUIPMENT_IDS, HOUSING_SIZES, LANGS } from '../types/domain'
import { about, ecogestes, economies, equipements, estimateSavings, faq } from './content'

const isI18n = (t: unknown) =>
  !!t &&
  typeof t === 'object' &&
  typeof (t as Record<string, unknown>).fr === 'string' &&
  ((t as Record<string, string>).fr ?? '').trim().length > 0 &&
  Object.keys(t).every((k) => (LANGS as readonly string[]).includes(k))

describe('equipements.json', () => {
  it('contient les 7 équipements, chacun une fois, ordonnés de 1 à 7', () => {
    expect(equipements.map((e) => e.id).sort()).toEqual([...EQUIPMENT_IDS].sort())
    expect(equipements.map((e) => e.order)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
  it('les 4 plus faciles d’abord, sans outil (proposition 4)', () => {
    const first = equipements.slice(0, 4)
    expect(first.map((e) => e.id).sort()).toEqual(['ampoule', 'coupe-veille', 'sablier', 'thermometre'])
    for (const e of first) expect(e.tools).toBeUndefined()
    expect(
      equipements
        .filter((e) => e.twoPeople)
        .map((e) => e.id)
        .sort(),
    ).toEqual(['bas-de-porte', 'joint'])
  })
  it.each(equipements.map((e) => [e.id, e] as const))('%s : textes traduits, 3 étapes, image, durée', (_id, e) => {
    for (const t of [e.title, e.specs, e.notice.text, e.gain, e.imageAlt]) expect(isI18n(t)).toBe(true)
    expect(e.steps).toHaveLength(3)
    for (const s of e.steps) expect(isI18n(s.text)).toBe(true)
    expect(e.image).toMatch(/^\/img\/[a-z0-9-]+\.(webp|png|jpg|svg)$/)
    for (const id of e.faqNodeIds) expect(faq.nodes.some((n) => n.id === id)).toBe(true)
    expect(Number.isInteger(e.minutes) && e.minutes > 0 && e.minutes <= 60).toBe(true)
    for (const t of [e.tools, e.gainCollective, e.extra?.text]) if (t !== undefined) expect(isI18n(t)).toBe(true)
    if (e.extra) expect(['info', 'alert']).toContain(e.extra.level)
    if (e.gainCollective) expect(e.heating).toBe(true)
    // Vidéos servies depuis public/video/, hors du cache hors connexion (proposition 12)
    if (e.video) expect(e.video).toMatch(/^\/video\/[a-z0-9-]+\.(mp4|webm)$/)
    if (e.videoHow) expect(e.videoHow).toMatch(/^\/video\/[a-z0-9-]+\.(mp4|webm)$/)
  })
  it('consignes clés : box internet sur le bloc, seuil « trop froid » sur le thermomètre', () => {
    const bloc = equipements.find((e) => e.id === 'coupe-veille')
    expect(bloc?.extra?.level).toBe('alert')
    expect(bloc?.extra?.text.fr).toMatch(/box/)
    const thermo = equipements.find((e) => e.id === 'thermometre')
    expect(thermo?.extra?.text.fr).toMatch(/18 °C/)
    expect(thermo?.extra?.contact).toBe(true)
  })
})

describe('estimateSavings', () => {
  it('additionne les équipements posés', () => {
    expect(estimateSavings(['joint', 'ampoule'], 't1')).toBe(
      economies.perEquipment.joint.t1 + economies.perEquipment.ampoule.t1,
    )
  })
  it('chauffage de l’immeuble : sans joint, bas de porte ni thermomètre (proposition 5)', () => {
    const all = [...EQUIPMENT_IDS]
    const heatingIds = equipements.filter((e) => e.heating).map((e) => e.id)
    expect(heatingIds.sort()).toEqual(['bas-de-porte', 'joint', 'thermometre'])
    const withoutHeating = all
      .filter((id) => !heatingIds.includes(id))
      .reduce((s, id) => s + economies.perEquipment[id].t2_t3, 0)
    expect(estimateSavings(all, 't2_t3', 'collective')).toBe(withoutHeating)
    expect(estimateSavings(all, 't2_t3', 'electric')).toBe(estimateSavings(all, 't2_t3'))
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
  it('gestes : ids uniques, saison et équipement valides, des gestes d’été (proposition 11)', () => {
    const ids = ecogestes.tips.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const t of ecogestes.tips) {
      expect(isI18n(t.text)).toBe(true)
      if (t.season) expect(['winter', 'summer']).toContain(t.season)
      if (t.equipment) expect(EQUIPMENT_IDS).toContain(t.equipment)
    }
    expect(ecogestes.tips.filter((t) => t.season === 'summer').length).toBeGreaterThanOrEqual(2)
    expect(ecogestes.tips.filter((t) => !t.season).length).toBeGreaterThanOrEqual(3)
  })
})

describe('apropos.json', () => {
  it('photos réelles servies depuis public/img, avec texte alternatif', () => {
    for (const p of about.photos) {
      expect(p.src).toMatch(/^\/img\/[a-z0-9-]+\.(webp|jpg|png)$/)
      expect(isI18n(p.alt)).toBe(true)
    }
  })
})

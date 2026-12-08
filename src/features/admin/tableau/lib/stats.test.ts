import { describe, expect, it } from 'vitest'
import { metas, Q_BILLS, Q_EQUIP, Q_FACES, stats } from './fixtures'
import { countFaqViews, heatingBars, housingBars, journeyStats, langBars, questionBlocks, splitFaqViews } from './stats'

describe('stats', () => {
  it('répartit par logement dans l’ordre, sans « non précisé » vide', () => {
    expect(housingBars(stats).map((b) => [b.label, b.count, b.pct])).toEqual([
      ['Studio / T1', 3, 38],
      ['T2 – T3', 3, 38],
      ['T4 et plus', 2, 25],
    ])
    expect(housingBars({ ...stats, by_housing: { unknown: 1 } }).at(-1)).toMatchObject({
      label: 'Non précisé',
      count: 1,
    })
  })

  it('trie les langues de la plus à la moins utilisée', () => {
    expect(langBars(stats).map((b) => b.key)).toEqual(['fr', 'ar', 'en', 'tr'])
    expect(langBars({ ...stats, by_lang: { fr: 1, sq: 2 } as never }).map((b) => b.key)).toEqual(['sq', 'fr'])
    expect(langBars(stats)[0].label).toBe('Français (FR)')
  })

  it('construit les blocs de questions sans les textes libres', () => {
    const blocks = questionBlocks(stats, metas)
    expect(blocks.map((b) => b.id)).toEqual([Q_EQUIP, Q_FACES, Q_BILLS])

    const equip = blocks[0]
    expect(equip.multiple).toBe(true)
    // ordre de l'éditeur, option sans réponse à 0, valeur inconnue à la fin
    expect(equip.bars.map((b) => [b.label, b.count, b.pct])).toEqual([
      ['Ampoule LED', 8, 100],
      ['Kit robinet', 4, 50],
      ['Joint isolant', 0, 0],
      ['ancien', 1, 13],
    ])

    expect(blocks[1].bars.map((b) => b.label)).toEqual(['Positif', 'Moyen', 'Négatif'])
    expect(blocks[2]).toMatchObject({ active: false, answered: 7 })
  })

  it('garde les valeurs brutes si les libellés manquent (compte partenaire)', () => {
    const [equip] = questionBlocks(stats, [])
    expect(equip.bars.map((b) => b.label)).toEqual(['ampoule', 'robinet', 'ancien'])
  })

  it('compte les vues de FAQ et sépare les problèmes non réglés', () => {
    const rows = ['a.x', 'b.y', 'a.x', 'robinet.non-regle', 'c.z', 'robinet.non-regle', 'joint.non-regle'].map(
      (faq_node_id) => ({ faq_node_id }),
    )
    expect(countFaqViews(rows, 2)).toEqual([
      { id: 'a.x', count: 2 },
      { id: 'robinet.non-regle', count: 2 },
    ])
    const { top, unresolved } = splitFaqViews(rows)
    expect(top.map((f) => f.id)).toEqual(['a.x', 'b.y', 'c.z'])
    expect(unresolved).toEqual([
      { id: 'robinet.non-regle', count: 2 },
      { id: 'joint.non-regle', count: 1 },
    ])
  })

  it('répartit par chauffage, « non renseigné » seulement s’il y en a', () => {
    const withHeating = { ...stats, by_heating: { electric: 4, boiler: 2, collective: 1, dont_know: 1 } }
    expect(heatingBars(withHeating).map((b) => [b.label, b.count, b.pct])).toEqual([
      ['Radiateurs électriques', 4, 50],
      ['Chaudière individuelle', 2, 25],
      ['Chauffage collectif', 1, 13],
      ['Ne sait pas', 1, 13],
    ])
    expect(heatingBars({ ...stats, by_heating: { unknown: 8 } }).at(-1)).toMatchObject({
      label: 'Non renseigné',
      count: 8,
      pct: 100,
    })
    expect(heatingBars(stats).every((b) => b.count === 0)).toBe(true)
  })
})

describe('journeyStats', () => {
  const rows = [
    { event: 'qr_kit', equipment: null, happened_on: '2026-12-07' }, // lundi
    { event: 'qr_kit', equipment: null, happened_on: '2026-12-13' }, // dimanche, même semaine
    { event: 'qr_kit', equipment: null, happened_on: '2026-12-14' }, // lundi suivant
    { event: 'fiche_open', equipment: 'joint', happened_on: '2026-12-08' },
    { event: 'fiche_open', equipment: 'joint', happened_on: '2026-12-08' },
    { event: 'fiche_open', equipment: 'thermometre', happened_on: '2026-12-08' },
    { event: 'installed', equipment: 'joint', happened_on: '2026-12-09' },
    { event: 'installed', equipment: 'thermometre', happened_on: '2026-12-15' },
    { event: 'uninstalled', equipment: 'thermometre', happened_on: '2026-12-16' },
    { event: 'survey_sent', equipment: null, happened_on: '2026-12-16' },
  ] as const

  it('compte chaque événement, tous à zéro par défaut', () => {
    const j = journeyStats([...rows])
    expect(j.totals).toEqual({
      qr_kit: 3,
      qr_survey: 0,
      fiche_open: 3,
      installed: 2,
      uninstalled: 1,
      survey_open: 0,
      survey_sent: 1,
    })
    expect(journeyStats([]).totals.qr_kit).toBe(0)
  })

  it('liste les 7 équipements dans l’ordre d’affichage', () => {
    const j = journeyStats([...rows])
    expect(j.byEquipment.map((e) => e.id)).toEqual([
      'thermometre',
      'sablier',
      'coupe-veille',
      'ampoule',
      'robinet',
      'bas-de-porte',
      'joint',
    ])
    expect(j.byEquipment.find((e) => e.id === 'joint')).toEqual({
      id: 'joint',
      fiche_open: 2,
      installed: 1,
      uninstalled: 0,
    })
    expect(j.byEquipment.find((e) => e.id === 'thermometre')).toMatchObject({
      fiche_open: 1,
      installed: 1,
      uninstalled: 1,
    })
  })

  it('groupe par semaine (lundi), sans compter l’équipement inconnu', () => {
    const j = journeyStats([...rows, { event: 'installed', equipment: 'inconnu', happened_on: '2026-12-09' }])
    expect(j.weeks).toEqual([
      { week: '2026-12-07', installed: 2, qr_kit: 2 },
      { week: '2026-12-14', installed: 1, qr_kit: 1 },
    ])
    expect(j.byEquipment.reduce((n, e) => n + e.installed, 0)).toBe(2)
  })
})

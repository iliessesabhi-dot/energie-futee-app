import { describe, expect, it } from 'vitest'
import { metas, Q_BILLS, Q_EQUIP, Q_FACES, stats } from './fixtures'
import { countFaqViews, housingBars, langBars, questionBlocks, splitFaqViews } from './stats'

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
    expect(langBars(stats).map((b) => b.key)).toEqual(['fr', 'ar', 'tr', 'ro'])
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
})

import { describe, expect, it } from 'vitest'
import { hasImpact, impactData } from './impact'
import { SAMPLE_METAS, SAMPLE_STATS } from './impactSample'

describe('synthèse d’impact (cahier des charges V3)', () => {
  const d = impactData(SAMPLE_STATS, SAMPLE_METAS)

  it('trie le taux de pose du plus posé au moins posé, sans « aucun »', () => {
    expect(d.pose?.bars.map((b) => `${b.key} ${b.pct}`)).toEqual([
      'ampoule 96',
      'coupe-veille 90',
      'joint 74',
      'thermometre 72',
      'bas-de-porte 68',
      'sablier 64',
      'robinet 54',
    ])
    expect(d.pose?.bars[0].label).toBe('Ampoule LED')
  })

  it('freins : parts du total des causes, sans « tout est posé » ni cause à zéro', () => {
    expect(d.freins?.mentions).toBe(24)
    expect(d.freins?.bars.map((b) => `${b.key} ${b.pct}`)).toEqual([
      'pas_adapte 50',
      'peur_abimer 25',
      'trop_difficile 13',
      'pas_le_temps 8',
      'autre 4',
    ])
  })

  it('écogestes : 5 axes à libellé court, sans « autre »', () => {
    expect(d.gestes?.bars.map((b) => `${b.label} ${b.pct}`)).toEqual([
      'Bloc éteint la nuit 88',
      '19 °C surveillé 74',
      'Douche 5 min 46',
      'Aération radiateur coupé 82',
      'Radiateurs dégagés 68',
    ])
  })

  it('confort : ordre froid → chaud, libellés sans émoji', () => {
    expect(d.confort?.bars.map((b) => `${b.label} ${b.pct}`)).toEqual([
      'J’ai souvent froid 18',
      'C’est moyen 32',
      'J’ai plus chaud 50',
    ])
  })

  it('rien sans les questions du questionnaire V3', () => {
    expect(hasImpact(impactData({ total: 3, threshold: 5, below_threshold: false, questions: [] }))).toBe(false)
  })
})

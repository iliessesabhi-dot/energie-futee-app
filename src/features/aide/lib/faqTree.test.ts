import { describe, expect, it } from 'vitest'
import { faq } from '../../../lib/content'
import type { FaqContent } from '../../../types/domain'
import { findEntry, notSolvedId, reachableIds, resolveNode } from './faqTree'

const t = (fr: string) => ({ fr })
const demo: FaqContent = {
  entries: [
    { id: 'a', label: t('A'), icon: 'tap', start: 'a.q' },
    { id: 'b', label: t('B'), icon: 'door', start: 'b.r' },
  ],
  nodes: [
    {
      id: 'a.q',
      kind: 'question',
      text: t('?'),
      choices: [
        { label: t('1'), next: 'a.r1' },
        { label: t('2'), next: 'a.q' }, // boucle volontaire
      ],
    },
    { id: 'a.r1', kind: 'answer', title: t('R1'), text: t('…') },
    { id: 'b.r', kind: 'answer', title: t('R'), text: t('…') },
  ],
}

describe('arbre de dépannage', () => {
  it('trouve les nœuds atteignables sans boucler', () => {
    expect([...reachableIds(demo, 'a.q')].sort()).toEqual(['a.q', 'a.r1'])
  })
  it('affiche le nœud demandé s’il est dans la branche', () => {
    const entry = findEntry(demo, 'a')!
    expect(resolveNode(demo, entry, 'a.r1')?.id).toBe('a.r1')
  })
  it('repart du début si le nœud est inconnu ou d’une autre branche', () => {
    const entry = findEntry(demo, 'a')!
    expect(resolveNode(demo, entry, 'b.r')?.id).toBe('a.q')
    expect(resolveNode(demo, entry, 'inconnu')?.id).toBe('a.q')
    expect(resolveNode(demo, entry, null)?.id).toBe('a.q')
  })
  it('entrée inconnue : undefined', () => {
    expect(findEntry(demo, 'zzz')).toBeUndefined()
  })
  it('id « non réglé » au format du compteur', () => {
    expect(notSolvedId('robinet')).toMatch(/^[a-z0-9][a-z0-9_.-]{0,63}$/)
  })
  it('chaque branche du vrai contenu finit par une réponse', () => {
    for (const e of faq.entries) {
      const ids = reachableIds(faq, e.start)
      expect(faq.nodes.some((n) => ids.has(n.id) && n.kind === 'answer')).toBe(true)
      expect(ids.has(notSolvedId(e.id))).toBe(false)
    }
  })
})

describe('pictogrammes', () => {
  it('chaque icône des contenus a un dessin', async () => {
    const { ICON_PATHS } = await import('../components/iconPaths')
    const { ecogestes } = await import('../../../lib/content')
    const used = [
      ...faq.entries.map((e) => e.icon),
      ...ecogestes.topConsumers.map((c) => c.icon),
      ...ecogestes.tips.map((t) => t.icon),
    ]
    for (const name of used) expect(Object.keys(ICON_PATHS)).toContain(name)
  })
})

import { describe, expect, it } from 'vitest'
import { faq } from '../../../../lib/content'
import { faqLabel } from './api'

describe('libellés de la FAQ', () => {
  const entry = faq.entries[0]

  it('nomme un problème non réglé par son entrée', () => {
    expect(faqLabel(`${entry.id}.non-regle`)).toBe(entry.label.fr)
    expect(faqLabel('inconnu.non-regle')).toBe('inconnu')
  })

  it('garde l’identifiant d’un nœud inconnu', () => {
    expect(faqLabel('n-existe.pas')).toBe('n-existe.pas')
  })

  it('préfixe un nœud connu par son entrée', () => {
    const node = faq.nodes.find((n) => n.id.split('.')[0] === entry.id)
    if (!node) return
    expect(faqLabel(node.id).startsWith(`${entry.label.fr} · `)).toBe(true)
  })
})

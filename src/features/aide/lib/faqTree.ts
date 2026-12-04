// Navigation dans l'arbre de dépannage (content/faq.json). Logique pure, testée dans faqTree.test.ts.
import type { FaqContent, FaqNode } from '../../../types/domain'

export type FaqEntry = FaqContent['entries'][number]

/** Ids des nœuds atteignables depuis un nœud de départ (parcours en largeur, cycles ignorés). */
export function reachableIds(content: FaqContent, startId: string): Set<string> {
  const index = new Map(content.nodes.map((n) => [n.id, n]))
  const seen = new Set<string>()
  const queue = [startId]
  while (queue.length > 0) {
    const id = queue.shift()!
    if (seen.has(id)) continue
    const node = index.get(id)
    if (!node) continue
    seen.add(id)
    if (node.kind === 'question') for (const c of node.choices) queue.push(c.next)
  }
  return seen
}

export function findEntry(content: FaqContent, entryId: string | undefined): FaqEntry | undefined {
  return content.entries.find((e) => e.id === entryId)
}

/**
 * Nœud à afficher pour un point d'entrée. `nodeId` vient de l'URL (?n=…) : s'il est inconnu ou
 * n'appartient pas à cette branche, on repart du début de la branche.
 */
export function resolveNode(content: FaqContent, entry: FaqEntry, nodeId: string | null): FaqNode | undefined {
  const index = new Map(content.nodes.map((n) => [n.id, n]))
  if (nodeId && reachableIds(content, entry.start).has(nodeId)) return index.get(nodeId)
  return index.get(entry.start)
}

/** Id compté quand la personne touche « Mon problème n'est pas réglé » (compteur faq_views). */
export const notSolvedId = (entryId: string) => `${entryId}.non-regle`

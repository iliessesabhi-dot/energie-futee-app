// Parcours de l'écran Dépannage et de l'écran Écogestes (rendu React, sans réseau).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../lib/i18n'
import AideRoutes from '.'
import { resetFaqViewsForTests } from './lib/faqViews'
import { faq, getFaqNode } from '../../lib/content'
import type { FaqAnswerNode, FaqQuestionNode } from '../../types/domain'
import { reachableIds } from './lib/faqTree'

// Les tests suivent le contenu réel (lot F) : branche du robinet, quelle que soit sa forme.
const entry = faq.entries.find((e) => e.id === 'robinet')!
const start = getFaqNode(entry.start) as FaqQuestionNode
const answer = faq.nodes.find((n) => n.kind === 'answer' && reachableIds(faq, entry.start).has(n.id)) as FaqAnswerNode
const other = faq.entries.find((e) => e.id !== entry.id)!

const rpc = vi.hoisted(() => vi.fn().mockResolvedValue({ data: null, error: null }))
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

beforeAll(() => {
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  rpc.mockClear()
  resetFaqViewsForTests()
  void i18n.changeLanguage('fr')
})

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route path="/aide/*" element={<AideRoutes />} />
        <Route path="/ecogestes/*" element={<AideRoutes />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Dépannage', () => {
  it('liste les équipements', () => {
    renderAt('/aide')
    expect(screen.getByRole('link', { name: /Robinet/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Voir les aides/ })).toBeTruthy()
  })

  it('pose la question, puis suit un bouton, et compte chaque étape', () => {
    renderAt(`/aide/${entry.id}`)
    expect(screen.getByRole('heading', { name: start.text.fr })).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('log_faq_view', { p_node_id: start.id, p_lang: 'fr', p_partner_code: null })
    const choice = start.choices[0]
    fireEvent.click(screen.getByRole('link', { name: choice.label.fr }))
    const next = getFaqNode(choice.next)!
    const heading = next.kind === 'question' ? next.text.fr : next.title.fr
    expect(screen.getByRole('heading', { name: heading })).toBeTruthy()
    expect(rpc).toHaveBeenLastCalledWith('log_faq_view', expect.objectContaining({ p_node_id: next.id }))
  })

  it('« pas réglé » affiche le contact CCAS et le compte', () => {
    renderAt(`/aide/${entry.id}?n=${answer.id}`)
    fireEvent.click(screen.getByRole('button', { name: /pas réglé/ }))
    expect(screen.getByText('Contactez le CCAS')).toBeTruthy()
    expect(rpc).toHaveBeenLastCalledWith(
      'log_faq_view',
      expect.objectContaining({ p_node_id: `${entry.id}.non-regle` }),
    )
  })

  it('un nœud d’une autre branche dans l’URL ramène au début', () => {
    renderAt(`/aide/${entry.id}?n=${other.start}`)
    expect(screen.getByRole('heading', { name: start.text.fr })).toBeTruthy()
  })

  it('entrée inconnue : message simple', () => {
    renderAt('/aide/inconnu')
    expect(screen.getByText("Cette page n'existe pas.")).toBeTruthy()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('suit la langue choisie', async () => {
    await i18n.changeLanguage('tr')
    renderAt(`/aide/${entry.id}`)
    expect(screen.getByRole('heading', { name: start.text.tr ?? start.text.fr })).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('log_faq_view', expect.objectContaining({ p_lang: 'tr' }))
  })
})

describe('Écogestes', () => {
  it('affiche l’étiquette A à G, les postes et les aides avec un lien sûr', () => {
    renderAt('/ecogestes')
    const bars = screen.getAllByRole('listitem').filter((li) => /^[A-G]( :|$)/.test(li.textContent ?? ''))
    expect(bars.map((li) => li.textContent![0])).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G'])
    expect(screen.getByText('Chauffage électrique')).toBeTruthy()
    const links = screen.getAllByRole('link', { name: /Ouvrir le site/ })
    expect(links.length).toBeGreaterThan(0)
    for (const a of links) {
      expect(a.getAttribute('href')).toMatch(/^https:\/\//)
      expect(a.getAttribute('rel')).toContain('noopener')
    }
  })
})

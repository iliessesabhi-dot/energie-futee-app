// Parcours de l'écran Dépannage et de l'écran Écogestes (rendu React, sans réseau).
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../lib/i18n'
import AideRoutes from '.'
import { resetAdoptedCacheForTests } from './lib/adopted'
import { resetFaqViewsForTests } from './lib/faqViews'
import { faq, getFaqNode } from '../../lib/content'
import type { FaqAnswerNode, FaqQuestionNode } from '../../types/domain'
import { reachableIds } from './lib/faqTree'
import { storage } from '../../lib/storage'
import { resetPartnerCacheForTests } from '../../lib/partner'

// Les tests suivent le contenu réel (lot F) : branche du robinet, quelle que soit sa forme.
const entry = faq.entries.find((e) => e.id === 'robinet')!
const start = getFaqNode(entry.start) as FaqQuestionNode
const answer = faq.nodes.find((n) => n.kind === 'answer' && reachableIds(faq, entry.start).has(n.id)) as FaqAnswerNode
const other = faq.entries.find((e) => e.id !== entry.id)!

// Hors connexion : get_partner_public échoue, le contact reste celui gardé sur le téléphone (partnerInfo)
const rpc = vi.hoisted(() => vi.fn().mockResolvedValue({ data: null, error: new Error('hors connexion') }))
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

beforeAll(() => {
  window.scrollTo = () => {}
})
afterEach(() => {
  cleanup()
  rpc.mockClear()
  storage.remove('partner')
  storage.remove('partnerInfo')
  resetPartnerCacheForTests()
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

  it('« pas réglé » : écran à montrer, contact du partenaire et compteur', () => {
    storage.set('partner', 'mulhouse')
    storage.setJson('partnerInfo', {
      code: 'mulhouse',
      info: { name: 'Service social de Mulhouse', phone: '03 89 00 00 00', hours: { fr: 'Lundi, 9 h' }, place: null },
    })
    renderAt(`/aide/${entry.id}?n=${answer.id}`)
    fireEvent.click(screen.getByRole('button', { name: /pas réglé/ }))
    expect(screen.getByText('Montrez cet écran à votre conseiller')).toBeTruthy()
    const shown = screen.getByText('Montrez cet écran à votre conseiller').parentElement!
    expect(within(shown).getByText(entry.label.fr)).toBeTruthy()
    expect(within(shown).getByText(answer.title.fr)).toBeTruthy()
    expect(screen.getByText('Qui peut vous aider ?')).toBeTruthy()
    expect(screen.getByText('Service social de Mulhouse')).toBeTruthy()
    expect(screen.getByRole('link', { name: /Appeler/ }).getAttribute('href')).toBe('tel:0389000000')
    expect(screen.queryByText(/CCAS/)).toBeNull()
    expect(screen.getByRole('link', { name: /Voir les aides/ })).toBeTruthy()
    expect(rpc).toHaveBeenLastCalledWith(
      'log_faq_view',
      expect.objectContaining({ p_node_id: `${entry.id}.non-regle` }),
    )
  })

  it('« pas réglé » sans partenaire : message simple, sans contact ni CCAS', () => {
    renderAt(`/aide/${entry.id}?n=${answer.id}`)
    fireEvent.click(screen.getByRole('button', { name: /pas réglé/ }))
    expect(screen.getByText(i18n.t('aide:noContact'))).toBeTruthy()
    expect(screen.queryByTestId('partner-contact')).toBeNull()
    expect(screen.queryByText(/CCAS/)).toBeNull()
    expect(rpc).toHaveBeenLastCalledWith(
      'log_faq_view',
      expect.objectContaining({ p_node_id: `${entry.id}.non-regle` }),
    )
  })

  it('« pas réglé » sur une question : l’équipement seulement', () => {
    renderAt(`/aide/${entry.id}`)
    fireEvent.click(screen.getByRole('button', { name: /pas réglé/ }))
    const shown = screen.getByText('Montrez cet écran à votre conseiller').parentElement!
    expect(within(shown).getByText(entry.label.fr)).toBeTruthy()
    expect(within(shown).queryByText('Problème')).toBeNull()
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
  it('affiche « Astuces » et le geste de la semaine en haut', () => {
    renderAt('/ecogestes')
    expect(screen.getByRole('heading', { name: 'Astuces' })).toBeTruthy()
    const weekly = screen.getByRole('heading', { name: 'Le geste de la semaine' })
    const label = screen.getByRole('heading', { name: /étiquette énergie/ })
    expect(weekly.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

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

describe('Écogestes : gestes adoptés', () => {
  it('une case « Je le fais » donne un badge, gardé sur le téléphone', () => {
    storage.remove('ecoAdopted')
    resetAdoptedCacheForTests()
    renderAt('/ecogestes')
    const boxes = screen.getAllByRole('button', { name: /Je le fais/ })
    expect(screen.queryByText(/Geste adopté/)).toBeNull()
    fireEvent.click(boxes[0])
    expect(screen.getAllByText(/Geste adopté/)).toHaveLength(1)
    expect(storage.getJson<string[]>('ecoAdopted', [])).toHaveLength(1)
    fireEvent.click(boxes[0])
    expect(screen.queryByText(/Geste adopté/)).toBeNull()
    storage.remove('ecoAdopted')
    resetAdoptedCacheForTests()
  })
})

// Parcours de l'écran Dépannage et de l'écran Écogestes (rendu React, sans réseau).
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../lib/i18n'
import AideRoutes from '.'
import { resetFaqViewsForTests } from './lib/faqViews'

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

  it('pose la question, puis donne la réponse, et compte chaque étape', () => {
    renderAt('/aide/robinet')
    expect(screen.getByRole('heading', { name: 'Où se trouve le problème ?' })).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('log_faq_view', {
      p_node_id: 'robinet.fuite',
      p_lang: 'fr',
      p_partner_code: null,
    })
    fireEvent.click(screen.getByRole('link', { name: /Le jet est trop faible/ }))
    expect(screen.getByRole('heading', { name: "C'est normal au début." })).toBeTruthy()
    expect(rpc).toHaveBeenLastCalledWith('log_faq_view', expect.objectContaining({ p_node_id: 'robinet.fuite.debit' }))
  })

  it('« pas réglé » affiche le contact CCAS et le compte', () => {
    renderAt('/aide/robinet?n=robinet.fuite.joint')
    fireEvent.click(screen.getByRole('button', { name: /pas réglé/ }))
    expect(screen.getByText('Contactez le CCAS')).toBeTruthy()
    expect(rpc).toHaveBeenLastCalledWith('log_faq_view', expect.objectContaining({ p_node_id: 'robinet.non-regle' }))
  })

  it('un nœud d’une autre branche dans l’URL ramène au début', () => {
    renderAt('/aide/robinet?n=ampoule.recyclage')
    expect(screen.getByRole('heading', { name: 'Où se trouve le problème ?' })).toBeTruthy()
  })

  it('entrée inconnue : message simple', () => {
    renderAt('/aide/inconnu')
    expect(screen.getByText("Cette page n'existe pas.")).toBeTruthy()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('suit la langue choisie', async () => {
    await i18n.changeLanguage('tr')
    renderAt('/aide/robinet')
    expect(screen.getByRole('heading', { name: 'Sorun nerede?' })).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('log_faq_view', expect.objectContaining({ p_lang: 'tr' }))
  })
})

describe('Écogestes', () => {
  it('affiche l’étiquette A à G, les postes et les aides avec un lien sûr', () => {
    renderAt('/ecogestes')
    for (const c of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) expect(screen.getByText(c)).toBeTruthy()
    expect(screen.getByText('Chauffage électrique')).toBeTruthy()
    const links = screen.getAllByRole('link', { name: /Ouvrir le site/ })
    expect(links.length).toBeGreaterThan(0)
    for (const a of links) {
      expect(a.getAttribute('href')).toMatch(/^https:\/\//)
      expect(a.getAttribute('rel')).toContain('noopener')
    }
  })
})

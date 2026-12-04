import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../lib/i18n'
import { storage } from '../../lib/storage'
import KitRoutes from '.'
import { resetProgressCache } from './progress'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/aide/*" element={<p>page aide</p>} />
        <Route path="/*" element={<KitRoutes />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  localStorage.clear()
  resetProgressCache()
  rpc.mockReset().mockResolvedValue({ data: null, error: null })
  await act(() => i18n.changeLanguage('fr'))
})
afterEach(cleanup)

describe('accueil', () => {
  it('retient le logement et ouvre mon kit', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: /T4 et plus/ }))
    expect(storage.get('housing')).toBe('t4_plus')
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })

  it('affiche la structure qui a remis le kit', async () => {
    storage.set('partner', 'mulhouse')
    rpc.mockResolvedValue({ data: 'CCAS de Mulhouse', error: null })
    renderAt('/')
    expect(await screen.findByText('Kit remis par : CCAS de Mulhouse')).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('get_partner_name', { p_code: 'mulhouse' })
  })

  it("n'appelle pas le serveur sans code partenaire", () => {
    renderAt('/')
    expect(rpc).not.toHaveBeenCalled()
  })

  it("change la langue et passe l'arabe en droite à gauche", async () => {
    renderAt('/')
    await act(async () => fireEvent.click(screen.getByRole('button', { name: /العربية/ })))
    expect(document.documentElement.dir).toBe('rtl')
    expect(storage.get('lang')).toBe('ar')
  })
})

describe('mon kit', () => {
  it('coche un équipement, met à jour la jauge et garde la progression', () => {
    storage.set('housing', 't1')
    renderAt('/kit')
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
    expect(screen.getByText(/Posez un premier équipement/)).toBeTruthy()
    expect(screen.queryByTestId('savings-amount')).toBeNull()
    expect(screen.queryByText(/Jusqu'à/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Bloc 4 prises coupe-veille' }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1')
    expect(screen.getByTestId('savings-amount').textContent).toBe('28 € par an')
    expect(screen.getAllByText('Exemple').length).toBeGreaterThan(0)
    expect(JSON.parse(storage.get('kitProgress') ?? '{}')['coupe-veille'].installed).toBe(true)
  })

  it('relit la progression stockée', () => {
    storage.setJson('kitProgress', { ampoule: { installed: true, at: '2026-12-09' } })
    renderAt('/kit')
    expect(screen.getByText('1 posés sur 7')).toBeTruthy()
  })
})

describe('fiche', () => {
  it('affiche la consigne de sécurité, les 3 étapes et valide la pose', () => {
    renderAt('/kit/coupe-veille')
    expect(screen.getByRole('alert').textContent).toContain('Jamais de radiateur')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: /Posé chez moi/ }))
    expect(JSON.parse(storage.get('kitProgress') ?? '{}')['coupe-veille'].installed).toBe(true)
  })

  it('renvoie vers mon kit pour un équipement inconnu', () => {
    renderAt('/kit/grille-pain')
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })
})

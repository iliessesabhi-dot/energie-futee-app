// Page « Qui sommes-nous » (rendu React, sans réseau) : avec et sans structure partenaire.
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router'
import i18n from '../../lib/i18n'
import { resetPartnerCacheForTests } from '../../lib/partner'
import { storage } from '../../lib/storage'
import AproposPage from '.'

// Hors connexion : get_partner_public échoue, le contact reste celui gardé sur le téléphone (partnerInfo)
const rpc = vi.hoisted(() => vi.fn().mockResolvedValue({ data: null, error: new Error('hors connexion') }))
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

const t = i18n.t.bind(i18n)

beforeAll(() => {
  window.scrollTo = () => {}
})
beforeEach(() => {
  localStorage.clear()
  resetPartnerCacheForTests()
  rpc.mockClear()
})
afterEach(async () => {
  cleanup()
  await i18n.changeLanguage('fr')
})

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/qui-sommes-nous']}>
      <AproposPage />
    </MemoryRouter>,
  )

describe('page Qui sommes-nous', () => {
  it('sans partenaire : texte générique, pas de bloc contact', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: t('apropos:title') })).toBeTruthy()
    expect(screen.getByText(t('apropos:partner.none'))).toBeTruthy()
    expect(screen.queryByTestId('partner-contact')).toBeNull()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('avec un partenaire enregistré sur le téléphone : son nom et son contact', () => {
    storage.set('partner', 'mulhouse')
    storage.setJson('partnerInfo', {
      code: 'mulhouse',
      info: {
        name: 'CCAS de Mulhouse',
        phone: '03 89 00 00 00',
        hours: { fr: 'Du lundi au vendredi, 9 h à 12 h' },
        place: 'Accueil du CCAS (adresse fictive)',
      },
    })
    renderPage()
    expect(screen.queryByText(t('apropos:partner.none'))).toBeNull()
    const contact = screen.getByTestId('partner-contact')
    expect(contact.textContent).toContain('CCAS de Mulhouse')
    expect(contact.textContent).toContain('Du lundi au vendredi, 9 h à 12 h')
    expect(contact.textContent).toContain('Accueil du CCAS (adresse fictive)')
    expect(screen.getByRole('link', { name: /Appeler/ }).getAttribute('href')).toBe('tel:0389000000')
    // le nom est aussi dans la section « Qui vous a remis le kit ? »
    expect(screen.getAllByText('CCAS de Mulhouse').length).toBeGreaterThanOrEqual(2)
  })

  it('partenaire sans coordonnées : le nom seulement, pas de bloc contact', () => {
    storage.set('partner', 'mulhouse')
    storage.setJson('partnerInfo', { code: 'mulhouse', info: { name: 'CCAS de Mulhouse' } })
    renderPage()
    expect(screen.getByText('CCAS de Mulhouse')).toBeTruthy()
    expect(screen.queryByTestId('partner-contact')).toBeNull()
  })
})

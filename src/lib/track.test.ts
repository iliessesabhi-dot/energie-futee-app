// Compteurs de parcours : sans identifiant, une fois par ouverture si demandé, rien hors connexion.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { storage } from './storage'
import { resetTrackingForTests, trackEvent, type TrackArgs } from './track'

vi.mock('./supabase', () => ({ supabase: { rpc: vi.fn() } }))

describe('trackEvent', () => {
  const sent: TrackArgs[] = []
  const send = (args: TrackArgs) => {
    sent.push(args)
    return Promise.resolve()
  }
  beforeEach(() => {
    sent.length = 0
    resetTrackingForTests()
    localStorage.clear()
    document.documentElement.lang = 'tr'
  })
  afterEach(() => vi.restoreAllMocks())

  it('envoie l’événement, l’équipement, la langue et le partenaire du QR, rien d’autre', () => {
    storage.set('partner', 'mulhouse')
    expect(trackEvent('installed', { equipment: 'joint' }, send)).toBe(true)
    expect(sent).toEqual([{ p_event: 'installed', p_equipment: 'joint', p_lang: 'tr', p_partner_code: 'mulhouse' }])
  })

  it('sans QR partenaire : partenaire null', () => {
    trackEvent('survey_open', {}, send)
    expect(sent[0]).toMatchObject({ p_event: 'survey_open', p_equipment: null, p_partner_code: null })
  })

  it('once : une seule fois par ouverture de l’app et par équipement', () => {
    expect(trackEvent('fiche_open', { equipment: 'joint', once: true }, send)).toBe(true)
    expect(trackEvent('fiche_open', { equipment: 'joint', once: true }, send)).toBe(false)
    expect(trackEvent('fiche_open', { equipment: 'robinet', once: true }, send)).toBe(true)
    expect(sent).toHaveLength(2)
  })

  it('sans once : chaque coche compte', () => {
    trackEvent('installed', { equipment: 'joint' }, send)
    trackEvent('uninstalled', { equipment: 'joint' }, send)
    trackEvent('installed', { equipment: 'joint' }, send)
    expect(sent.map((s) => s.p_event)).toEqual(['installed', 'uninstalled', 'installed'])
  })

  it('hors connexion : rien n’est envoyé, rien ne casse', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    expect(trackEvent('qr_kit', { once: true }, send)).toBe(false)
    expect(sent).toHaveLength(0)
    vi.restoreAllMocks()
    // de retour en ligne, l'événement « once » n'a pas été consommé
    expect(trackEvent('qr_kit', { once: true }, send)).toBe(true)
  })

  it('une erreur réseau ne remonte pas', async () => {
    const failing = () => Promise.reject(new Error('offline'))
    expect(trackEvent('qr_kit', {}, failing)).toBe(true)
    const throwing = () => {
      throw new Error('boom')
    }
    expect(() => trackEvent('qr_kit', {}, throwing)).not.toThrow()
  })
})

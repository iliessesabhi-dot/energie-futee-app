import { afterEach, describe, expect, it, vi } from 'vitest'
import { storage } from '../../../lib/storage'
import { logFaqView, resetFaqViewsForTests } from './faqViews'

afterEach(() => {
  resetFaqViewsForTests()
  storage.remove('partner')
})

describe('compteur log_faq_view', () => {
  it('envoie id, langue et partenaire du QR', () => {
    storage.set('partner', 'mulhouse')
    const send = vi.fn().mockResolvedValue({})
    expect(logFaqView('robinet.fuite', 'tr', send)).toBe(true)
    expect(send).toHaveBeenCalledWith({ p_node_id: 'robinet.fuite', p_lang: 'tr', p_partner_code: 'mulhouse' })
  })
  it('partenaire absent : null', () => {
    const send = vi.fn().mockResolvedValue({})
    logFaqView('robinet.fuite', 'fr', send)
    expect(send.mock.calls[0][0].p_partner_code).toBeNull()
  })
  it('compte un nœud une seule fois par ouverture', () => {
    const send = vi.fn().mockResolvedValue({})
    logFaqView('x', 'fr', send)
    logFaqView('x', 'fr', send)
    expect(send).toHaveBeenCalledTimes(1)
  })
  it('une erreur réseau ne casse rien', async () => {
    const send = vi.fn().mockRejectedValue(new Error('offline'))
    expect(() => logFaqView('y', 'fr', send)).not.toThrow()
    const boom = vi.fn(() => {
      throw new Error('boom')
    })
    expect(() => logFaqView('z', 'fr', boom)).not.toThrow()
  })
})

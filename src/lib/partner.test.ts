// Contact public du partenaire : validé, gardé sur le téléphone pour le hors connexion.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasContact, parsePartnerPublic, refreshPartnerPublic, resetPartnerCacheForTests } from './partner'
import { storage } from './storage'

vi.mock('./supabase', () => ({ supabase: { rpc: vi.fn() } }))

const CCAS = {
  name: 'CCAS de Mulhouse',
  phone: '03 89 00 00 00',
  hours: { fr: 'Du lundi au vendredi, 9 h à 12 h' },
  place: 'Accueil du CCAS',
}

describe('parsePartnerPublic', () => {
  it('garde une réponse complète', () => {
    expect(parsePartnerPublic(CCAS)).toEqual(CCAS)
  })
  it('nom seul : contact vide, rien à montrer', () => {
    const p = parsePartnerPublic({ name: 'Bailleur', phone: null, hours: null, place: '  ' })
    expect(p).toEqual({ name: 'Bailleur', phone: null, hours: null, place: null })
    expect(hasContact(p)).toBe(false)
  })
  it('refuse une forme inattendue', () => {
    expect(parsePartnerPublic(null)).toBeNull()
    expect(parsePartnerPublic('CCAS')).toBeNull()
    expect(parsePartnerPublic({ phone: '03' })).toBeNull()
    expect(parsePartnerPublic({ name: 'X', hours: { en: 'no french' } })?.hours).toBeNull()
  })
})

describe('refreshPartnerPublic', () => {
  beforeEach(() => {
    localStorage.clear()
    resetPartnerCacheForTests()
  })

  it('garde la réponse sur le téléphone pour le hors connexion', async () => {
    const info = await refreshPartnerPublic('mulhouse', async () => ({ data: CCAS, error: null }))
    expect(info).toEqual(CCAS)
    expect(storage.getJson('partnerInfo', null)).toEqual({ code: 'mulhouse', info: CCAS })
  })

  it('code inconnu ou structure désactivée : efface la copie', async () => {
    storage.setJson('partnerInfo', { code: 'ancien', info: CCAS })
    expect(await refreshPartnerPublic('ancien', async () => ({ data: null, error: null }))).toBeNull()
    expect(storage.get('partnerInfo')).toBeNull()
  })

  it('hors connexion : undefined, la copie reste', async () => {
    storage.setJson('partnerInfo', { code: 'mulhouse', info: CCAS })
    expect(await refreshPartnerPublic('mulhouse', () => Promise.reject(new Error('offline')))).toBeUndefined()
    expect(storage.getJson('partnerInfo', null)).toEqual({ code: 'mulhouse', info: CCAS })
  })

  it('une seule lecture par ouverture de l’app', async () => {
    const fetcher = vi.fn(async () => ({ data: CCAS, error: null }))
    await Promise.all([refreshPartnerPublic('mulhouse', fetcher), refreshPartnerPublic('mulhouse', fetcher)])
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})

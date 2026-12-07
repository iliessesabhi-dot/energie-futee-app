// Nom et contact publics de la structure qui a remis le kit (proposition 7), lus à partir du code du QR
// (/b/<code> ou /q/<code>) par la RPC get_partner_public. Gardés sur le téléphone : le numéro reste
// visible hors connexion, par exemple dans le dépannage. Rien de personnel : ce sont les coordonnées
// publiques de la structure, saisies par l'association.
import { useEffect, useState } from 'react'
import type { I18nText, PartnerPublic } from '../types/domain'
import { storage } from './storage'
import { supabase } from './supabase'

const isI18n = (v: unknown): v is I18nText =>
  !!v && typeof v === 'object' && !Array.isArray(v) && typeof (v as { fr?: unknown }).fr === 'string'
const textOrNull = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** Valide la forme renvoyée par get_partner_public (ou relue sur le téléphone). null si inutilisable. */
export function parsePartnerPublic(data: unknown): PartnerPublic | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null
  const d = data as Record<string, unknown>
  const name = textOrNull(d.name)
  if (!name) return null
  return {
    name,
    phone: textOrNull(d.phone),
    hours: isI18n(d.hours) && d.hours.fr.trim() ? d.hours : null,
    place: textOrNull(d.place),
  }
}

/** Le partenaire a-t-il au moins un moyen de contact à montrer ? */
export const hasContact = (p: PartnerPublic | null | undefined): p is PartnerPublic =>
  !!p && !!(p.phone || p.hours || p.place)

function readSaved(code: string | null): PartnerPublic | null {
  if (!code) return null
  const saved = storage.getJson<{ code?: unknown; info?: unknown } | null>('partnerInfo', null)
  return saved && saved.code === code ? parsePartnerPublic(saved.info) : null
}

type Fetcher = (code: string) => PromiseLike<{ data: unknown; error: unknown }>
const defaultFetcher: Fetcher = (code) => supabase.rpc('get_partner_public', { p_code: code })

/** Une seule lecture réussie par ouverture de l'app et par code, partagée par tous les écrans. */
const pending = new Map<string, Promise<PartnerPublic | null | undefined>>()

/**
 * Relit le partenaire en ligne et met à jour la copie du téléphone.
 * Renvoie undefined si la base n'a pas répondu (hors connexion) : on garde alors la copie.
 */
export function refreshPartnerPublic(code: string, fetcher: Fetcher = defaultFetcher) {
  let p = pending.get(code)
  if (!p) {
    p = Promise.resolve(fetcher(code)).then(
      ({ data, error }) => {
        if (error) return undefined
        const info = parsePartnerPublic(data)
        if (info) storage.setJson('partnerInfo', { code, info })
        else storage.remove('partnerInfo')
        return info
      },
      () => undefined,
    )
    pending.set(code, p)
    // Pas de réponse (réseau faible) : on retentera au prochain écran qui en a besoin
    void p.then((info) => {
      if (info === undefined) pending.delete(code)
    })
  }
  return p
}

/** Nom et contact du partenaire du QR ; null sans QR partenaire, code inconnu ou pas encore chargé. */
export function usePartnerPublic(): PartnerPublic | null {
  const code = storage.get('partner')
  const [info, setInfo] = useState<PartnerPublic | null>(() => readSaved(code))
  useEffect(() => {
    if (!code) return
    let alive = true
    void refreshPartnerPublic(code).then((fresh) => {
      if (alive && fresh !== undefined) setInfo(fresh)
    })
    return () => {
      alive = false
    }
  }, [code])
  return info
}

/** Pour les tests seulement. */
export function resetPartnerCacheForTests() {
  pending.clear()
}

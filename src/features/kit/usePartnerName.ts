// Nom de la structure qui a remis le kit (ex. « CCAS de Mulhouse »), lu à partir du code du QR (/b/<code>).
// Sans connexion ou code inconnu : null, et l'accueil n'affiche simplement pas la ligne.
import { useEffect, useState } from 'react'
import { storage } from '../../lib/storage'
import { supabase } from '../../lib/supabase'

export function usePartnerName(): string | null {
  const [name, setName] = useState<string | null>(null)
  useEffect(() => {
    const code = storage.get('partner')
    if (!code) return
    let alive = true
    supabase
      .rpc('get_partner_name', { p_code: code })
      .then(({ data }) => {
        if (alive && typeof data === 'string' && data) setName(data)
      })
      .then(undefined, () => {
        /* hors connexion : on n'affiche rien */
      })
    return () => {
      alive = false
    }
  }, [])
  return name
}

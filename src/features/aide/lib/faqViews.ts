// Compteur anonyme des nœuds de FAQ vus (RPC log_faq_view, table faq_views).
// Envoie seulement : id du nœud, langue, code partenaire du QR. Jamais d'heure précise ni d'identifiant.
// Hors connexion ou en cas d'erreur, on n'insiste pas : le dépannage doit marcher sans réseau.
import { supabase } from '../../../lib/supabase'
import { storage } from '../../../lib/storage'

type Sender = (args: { p_node_id: string; p_lang: string; p_partner_code: string | null }) => PromiseLike<unknown>

const defaultSender: Sender = (args) => supabase.rpc('log_faq_view', args)

/** Un nœud n'est compté qu'une fois par ouverture de l'app (retours arrière, double rendu). */
const sent = new Set<string>()

export function logFaqView(nodeId: string, lang: string, send: Sender = defaultSender): boolean {
  if (sent.has(nodeId)) return false
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
  sent.add(nodeId)
  const partner = storage.get('partner')
  try {
    void Promise.resolve(send({ p_node_id: nodeId, p_lang: lang, p_partner_code: partner || null })).catch(() => {})
  } catch {
    /* pas de réseau : tant pis pour le compteur */
  }
  return true
}

/** Pour les tests seulement. */
export function resetFaqViewsForTests() {
  sent.clear()
}

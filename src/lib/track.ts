// Compteurs de parcours anonymes (proposition 10), sur le modèle du compteur de la FAQ (faq_views).
// Envoie seulement : l'événement, l'équipement éventuel, la langue de l'app, le code partenaire du QR.
// Ni identifiant, ni cookie, ni heure : la base garde le jour. Hors connexion ou en cas d'erreur, on n'insiste
// pas : le parcours doit marcher sans réseau. Un foyer qui ouvre 5 fois compte 5 fois : on lit des tendances.
import type { AppEvent, EquipmentId } from '../types/domain'
import { storage } from './storage'
import { supabase } from './supabase'

export interface TrackArgs {
  p_event: AppEvent
  p_equipment: EquipmentId | null
  p_lang: string
  p_partner_code: string | null
}
type Sender = (args: TrackArgs) => PromiseLike<unknown>

const defaultSender: Sender = (args) => supabase.rpc('log_app_event', args)

/** Événements déjà comptés depuis l'ouverture de l'app (option `once`). */
const seen = new Set<string>()

/**
 * Compte un événement. `once` : une seule fois par ouverture de l'app (fiche rouverte, retour arrière,
 * double rendu). Renvoie true si l'envoi est parti.
 */
export function trackEvent(
  event: AppEvent,
  options: { equipment?: EquipmentId; once?: boolean } = {},
  send: Sender = defaultSender,
): boolean {
  const key = `${event}:${options.equipment ?? ''}`
  if (options.once && seen.has(key)) return false
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false
  if (options.once) seen.add(key)
  const lang = (typeof document !== 'undefined' && document.documentElement.lang) || 'fr'
  try {
    void Promise.resolve(
      send({
        p_event: event,
        p_equipment: options.equipment ?? null,
        p_lang: lang,
        p_partner_code: storage.get('partner') || null,
      }),
    ).catch(() => {})
  } catch {
    /* pas de réseau : tant pis pour le compteur */
  }
  return true
}

/** Pour les tests seulement. */
export function resetTrackingForTests() {
  seen.clear()
}

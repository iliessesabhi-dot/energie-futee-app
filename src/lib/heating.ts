// Chauffage du foyer (proposition 5) : choisi d'une touche à l'accueil, gardé sur le téléphone,
// envoyé avec le questionnaire (bilan par type de chauffage). En chauffage de l'immeuble, l'app parle
// confort et santé : pas d'économie en euros sur le chauffage, qui passe par les charges.
import { HEATING_TYPES, type HeatingType } from '../types/domain'
import { storage } from './storage'

export const isHeating = (v: unknown): v is HeatingType =>
  typeof v === 'string' && (HEATING_TYPES as readonly string[]).includes(v)

/** Chauffage choisi à l'accueil, ou null s'il n'a pas été choisi. */
export function readHeating(): HeatingType | null {
  const v = storage.get('heating')
  return isHeating(v) ? v : null
}

export function saveHeating(heating: HeatingType) {
  storage.set('heating', heating)
}

/** Chauffage de l'immeuble : la facture de chauffage ne dépend pas (ou peu) du foyer. */
export const isCollective = (heating: HeatingType | null | undefined) => heating === 'collective'

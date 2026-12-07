// Mots de passe du back-office : règles communes (écran de changement, création de compte).
// Pas d'e-mail dans l'app : l'admin génère un mot de passe provisoire et le transmet lui-même.
import type { User } from '@supabase/supabase-js'

export const MIN_PASSWORD = 10
export const MAX_PASSWORD = 72

/** Sans I, l, O, 0, 1 : le mot de passe se dicte ou se recopie sans erreur. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'

/** Mot de passe provisoire aléatoire (12 caractères, tirage sans biais). */
export function generatePassword(length = 12): string {
  const limit = 256 - (256 % ALPHABET.length)
  let out = ''
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < limit && out.length < length) out += ALPHABET[b % ALPHABET.length]
    }
  }
  return out
}

/** Erreurs à afficher pour un mot de passe choisi (liste vide : valide). */
export function checkPassword(password: string, confirm?: string): string[] {
  const errors: string[] = []
  if (password.length < MIN_PASSWORD) errors.push(`Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`)
  else if (password.length > MAX_PASSWORD) errors.push(`Le mot de passe fait au plus ${MAX_PASSWORD} caractères.`)
  if (confirm !== undefined && password !== confirm) errors.push('Les deux mots de passe ne sont pas identiques.')
  return errors
}

/** Compte créé par un admin : il doit choisir son mot de passe avant tout accès (drapeau posé par le serveur). */
export function mustChangePassword(user: Pick<User, 'app_metadata'> | null | undefined): boolean {
  return user?.app_metadata?.must_change_password === true
}

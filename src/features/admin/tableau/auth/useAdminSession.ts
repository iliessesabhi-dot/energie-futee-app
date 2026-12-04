// Session du back-office : connexion par lien e-mail (Supabase Auth), puis lecture de la ligne staff.
// La ligne staff est créée par la base à la première connexion si une invitation existe
// (le super-admin s'active ainsi). Sans ligne staff : aucun accès.
import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabase'
import type { StaffMember } from '../../../../types/domain'
import { fetchMyStaff } from '../lib/api'
import { useAsync } from '../lib/useAsync'

export type AdminSession =
  | { status: 'loading' }
  | { status: 'signedOut'; error?: string }
  | { status: 'noAccess'; email: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; staff: StaffMember }

/** Erreur renvoyée par Supabase dans l'adresse du lien (#error_description=…), ex. lien expiré. */
export function linkError(hash: string): string | undefined {
  const p = new URLSearchParams(hash.replace(/^#/, ''))
  const code = p.get('error_code')
  if (!p.get('error') && !code) return undefined
  if (code === 'otp_expired') return 'Ce lien a expiré ou a déjà servi. Demandez un nouveau lien.'
  return p.get('error_description')?.replace(/\+/g, ' ') || 'Le lien de connexion ne fonctionne pas.'
}

export function useAdminSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [hashError] = useState(() => (typeof window === 'undefined' ? undefined : linkError(window.location.hash)))

  useEffect(() => {
    let alive = true
    void supabase.auth.getSession().then(({ data }) => alive && setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => alive && setSession(s))
    return () => {
      alive = false
      data.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id ?? null
  const email = session?.user.email ?? ''
  const staff = useAsync(userId, () => fetchMyStaff(userId!))

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  let state: AdminSession
  if (session === undefined) state = { status: 'loading' }
  else if (!userId) state = { status: 'signedOut', error: hashError }
  else if (staff.status === 'loading') state = { status: 'loading' }
  else if (staff.status === 'error') state = { status: 'error', message: staff.message }
  else state = staff.data ? { status: 'ready', staff: staff.data } : { status: 'noAccess', email }

  return { state, signOut }
}

/** Envoie le lien de connexion. Renvoie un message d'erreur en français, ou null si c'est parti. */
export async function sendMagicLink(email: string, redirectTo: string): Promise<string | null> {
  const clean = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return 'Adresse e-mail invalide.'
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    // true : la première connexion d'une personne invitée crée son compte (la base crée alors la ligne staff).
    // Une adresse sans invitation obtient un compte vide, sans aucun accès.
    options: { shouldCreateUser: true, emailRedirectTo: redirectTo },
  })
  if (!error) return null
  if (error.status === 429 || /rate limit|security purposes/i.test(error.message)) {
    return 'Trop de demandes. Attendez une minute avant de redemander un lien.'
  }
  return `Envoi impossible : ${error.message}`
}

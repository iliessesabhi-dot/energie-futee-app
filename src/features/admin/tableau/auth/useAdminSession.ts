// Session du back-office : connexion par lien e-mail (Supabase Auth), puis lecture de la ligne staff.
// La ligne staff est créée par la base à la première connexion si une invitation existe
// (le super-admin s'active ainsi). Sans ligne staff : aucun accès.
import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabase'
import type { StaffMember } from '../../../../types/domain'
import { mustChangePassword } from '../../auth/password'
import { fetchMyStaff } from '../lib/api'
import { useAsync } from '../lib/useAsync'

export type AdminSession =
  | { status: 'loading' }
  | { status: 'signedOut'; error?: string }
  | { status: 'mustChangePassword'; email: string }
  | { status: 'noAccess'; email: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; staff: StaffMember }

export function useAdminSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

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
  const pending = mustChangePassword(session?.user)
  const staff = useAsync(pending ? null : userId, () => fetchMyStaff(userId!))

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  let state: AdminSession
  if (session === undefined) state = { status: 'loading' }
  else if (!userId) state = { status: 'signedOut' }
  else if (mustChangePassword(session?.user)) state = { status: 'mustChangePassword', email }
  else if (staff.status === 'loading') state = { status: 'loading' }
  else if (staff.status === 'error') state = { status: 'error', message: staff.message }
  else state = staff.data ? { status: 'ready', staff: staff.data } : { status: 'noAccess', email }

  return { state, signOut }
}

/** Connexion par mot de passe. Renvoie un message d'erreur en français, ou null si c'est réussi. */
export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  const clean = email.trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) return 'Adresse e-mail invalide.'
  const { error } = await supabase.auth.signInWithPassword({ email: clean, password })
  if (!error) return null
  if (error.status === 429 || /rate limit/i.test(error.message)) {
    return 'Trop de tentatives. Attendez une minute avant de réessayer.'
  }
  if (/invalid login credentials/i.test(error.message)) return 'Adresse e-mail ou mot de passe incorrect.'
  return `Connexion impossible : ${error.message}`
}

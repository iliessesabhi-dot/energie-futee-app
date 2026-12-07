// Compte back-office connecté (session Supabase + ligne staff). La connexion elle-même est
// l'écran du lot D (/admin) : ici on lit seulement qui est connecté.
import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../../../../lib/supabase'
import { mustChangePassword } from '../../auth/password'
import type { StaffMember } from '../../../../types/domain'

export type StaffState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'must-change-password'; email: string }
  | { status: 'no-access'; email: string }
  | { status: 'ready'; me: StaffMember }

export function useStaff(): StaffState {
  const [state, setState] = useState<StaffState>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    async function load(user: User | undefined) {
      const userId = user?.id
      const email = user?.email
      if (!userId) return alive && setState({ status: 'signed-out' })
      if (mustChangePassword(user)) return alive && setState({ status: 'must-change-password', email: email ?? '' })
      const { data } = await supabase
        .from('staff')
        .select('user_id, email, role, partner_id, is_superadmin, display_name')
        .eq('user_id', userId)
        .maybeSingle()
      if (!alive) return
      setState(data ? { status: 'ready', me: data } : { status: 'no-access', email: email ?? '' })
    }
    void supabase.auth.getSession().then(({ data }) => load(data.session?.user))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void load(session?.user)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return state
}

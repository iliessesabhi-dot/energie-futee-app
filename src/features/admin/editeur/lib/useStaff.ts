// Compte back-office connecté (session Supabase + ligne staff). La connexion elle-même est
// l'écran du lot D (/admin) : ici on lit seulement qui est connecté.
import { useEffect, useState } from 'react'
import { supabase } from '../../../../lib/supabase'
import type { StaffMember } from '../../../../types/domain'

export type StaffState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'no-access'; email: string }
  | { status: 'ready'; me: StaffMember }

export function useStaff(): StaffState {
  const [state, setState] = useState<StaffState>({ status: 'loading' })

  useEffect(() => {
    let alive = true
    async function load(userId: string | undefined, email: string | undefined) {
      if (!userId) return alive && setState({ status: 'signed-out' })
      const { data } = await supabase
        .from('staff')
        .select('user_id, email, role, partner_id, is_superadmin, display_name')
        .eq('user_id', userId)
        .maybeSingle()
      if (!alive) return
      setState(data ? { status: 'ready', me: data } : { status: 'no-access', email: email ?? '' })
    }
    void supabase.auth.getSession().then(({ data }) => load(data.session?.user.id, data.session?.user.email))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void load(session?.user.id, session?.user.email)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return state
}

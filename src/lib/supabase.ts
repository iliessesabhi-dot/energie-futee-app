import { createClient } from '@supabase/supabase-js'
import { PUBLIC_SUPABASE_KEY, PUBLIC_SUPABASE_URL } from '../config'
import type { Database } from '../types/db'

const url = import.meta.env.VITE_SUPABASE_URL || PUBLIC_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || PUBLIC_SUPABASE_KEY

/**
 * Client Supabase unique de l'app. Seule la clé publique (publishable) est utilisée côté navigateur.
 * Ne jamais mettre la clé service_role dans une variable VITE_.
 */
export const supabase = createClient<Database>(url, anonKey, {
  auth: { persistSession: true, detectSessionInUrl: true },
})

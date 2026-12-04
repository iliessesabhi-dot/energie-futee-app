import { createClient } from '@supabase/supabase-js'
import type { Database } from '../types/db'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  console.warn('VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY manquant : voir .env.example')
}

/**
 * Client Supabase unique de l'app. Seule la clé publique (anon) est utilisée côté navigateur.
 * Ne jamais mettre la clé service_role dans une variable VITE_.
 */
export const supabase = createClient<Database>(url ?? 'http://localhost:54321', anonKey ?? 'missing-anon-key', {
  auth: { persistSession: true, detectSessionInUrl: true },
})

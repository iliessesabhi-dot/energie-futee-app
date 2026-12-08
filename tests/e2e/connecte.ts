// Back-office connecté, sans e-mail Supabase : la connexion est un mot de passe (pas de lien par courrier),
// et la fixture `base` répond à la place de la base. Ici on pose une session déjà ouverte dans le
// navigateur, puis on prépare les réponses de la base (ligne `staff`, chiffres, questions).
import type { Page } from '@playwright/test'
import type { FausseBase } from './fixtures'

/** Clé de session de supabase-js : sb-<référence du projet>-auth-token (src/config.ts). */
const CLE_SESSION = 'sb-pmuxikiihdxrbpxyvhcw-auth-token'

export const ID_MULHOUSE = '00000000-0000-4000-a000-000000000001'

export interface Compte {
  role: 'association' | 'partner'
  partner_id: string | null
}

/** Ouvre une session factice (jeton non vérifié : la base est simulée) et déclare la ligne `staff`. */
export async function connecter(page: Page, base: FausseBase, compte: Compte) {
  const user = {
    id: '33333333-3333-4333-8333-333333333333',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'test@exemple.org',
    app_metadata: {},
    user_metadata: {},
    created_at: '2026-12-01T00:00:00Z',
  }
  const session = {
    access_token: 'faux.jeton.test',
    refresh_token: 'faux-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  }
  await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [CLE_SESSION, JSON.stringify(session)] as const)
  base.table('staff', () => ({
    body: [
      {
        user_id: user.id,
        email: user.email,
        role: compte.role,
        partner_id: compte.partner_id,
        is_superadmin: false,
        display_name: 'Compte de test',
      },
    ],
  }))
  base.table('partners', () => ({
    body: [{ id: ID_MULHOUSE, code: 'mulhouse', name: 'CCAS de Mulhouse', active: true }],
  }))
}

const Q = (n: number) => `00000000-0000-4000-c000-${String(n).padStart(12, '0')}`
const opt = (value: string, fr: string) => ({ value, label: { fr } })

export const QUESTIONS_V3 = [
  {
    id: Q(1),
    type: 'multiple',
    label: { fr: 'Quels équipements du kit sont installés chez vous ?' },
    options: [opt('ampoule', 'Ampoule LED'), opt('joint', 'Joint'), opt('aucun', 'Aucun pour l’instant')],
    position: 1,
    active: true,
    questionnaire_id: 'qn1',
  },
  {
    id: Q(7),
    type: 'single',
    label: { fr: 'Conseilleriez-vous ce kit à un proche ?' },
    options: [opt('oui', 'Oui'), opt('non', 'Non')],
    position: 2,
    active: true,
    questionnaire_id: 'qn1',
  },
]

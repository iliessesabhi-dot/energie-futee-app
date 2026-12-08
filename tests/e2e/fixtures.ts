// Fixture commune : AUCUN test ne parle à la vraie base Supabase (production).
// Chaque appel à *.supabase.co est intercepté, enregistré et reçoit une réponse factice.
// Les tests importent `test` et `expect` d'ici, pas de @playwright/test.
import { test as base, expect } from '@playwright/test'

export interface AppelSupabase {
  /** Nom de la RPC (rest/v1/rpc/<nom>) ou chemin pour les autres appels */
  nom: string
  corps: unknown
}

type Reponse = { status?: number; body?: unknown }
type Gestionnaire = (corps: unknown) => Reponse

/** Appel REST sur une table (rest/v1/<table>), pour le back-office connecté. */
export interface AppelTable {
  methode: string
  /** Chaîne de requête PostgREST (« select=…&id=eq.… ») */
  requete: string
  corps: unknown
}
type GestionnaireTable = (appel: AppelTable) => Reponse

/** Questionnaire publié factice : une question de chaque type. */
export const QUESTIONNAIRE = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Bilan à 3 mois',
  partner_id: null,
  questions: [
    {
      id: 'q-installe',
      position: 1,
      type: 'single',
      label: { fr: 'Avez-vous posé le kit ?', ar: 'هل ركّبت العدة؟' },
      options: [
        { value: 'tout', label: { fr: 'Tout' } },
        { value: 'partie', label: { fr: 'Une partie' } },
        { value: 'rien', label: { fr: 'Rien' } },
      ],
      required: true,
      max_length: 280,
    },
    {
      id: 'q-facture',
      position: 2,
      type: 'faces3',
      label: { fr: 'Votre facture a-t-elle baissé ?' },
      options: [],
      required: true,
      max_length: 280,
    },
    {
      id: 'q-utiles',
      position: 3,
      type: 'multiple',
      label: { fr: 'Quels équipements servent le plus ?' },
      options: [
        { value: 'ampoule', label: { fr: 'Ampoule' } },
        { value: 'robinet', label: { fr: 'Robinet' } },
      ],
      required: false,
      max_length: 280,
    },
    {
      id: 'q-remarque',
      position: 4,
      type: 'text',
      label: { fr: 'Une remarque ?' },
      options: [],
      required: false,
      max_length: 280,
    },
  ],
}

/** Fiche publique du partenaire « mulhouse » (get_partner_public). Coordonnées fictives. */
export const PARTENAIRE_MULHOUSE = {
  name: 'CCAS de Mulhouse',
  phone: '03 89 00 00 00',
  hours: { fr: 'Du lundi au vendredi, 9 h à 12 h' },
  place: 'Accueil du CCAS (adresse fictive)',
}

const PAR_DEFAUT: Record<string, Gestionnaire> = {
  get_published_questionnaire: () => ({ body: QUESTIONNAIRE }),
  submit_response: () => ({ body: '22222222-2222-4222-8222-222222222222' }),
  log_faq_view: () => ({ status: 204 }),
  log_app_event: () => ({ status: 204 }),
  get_partner_public: (corps) => ({
    body: (corps as { p_code?: string } | null)?.p_code === 'mulhouse' ? PARTENAIRE_MULHOUSE : null,
  }),
}

export class FausseBase {
  readonly appels: AppelSupabase[] = []
  private gestionnaires: Record<string, Gestionnaire> = { ...PAR_DEFAUT }
  private tables: Record<string, GestionnaireTable> = {}
  /** Écritures reçues par les tables (POST, PATCH, DELETE), pour vérifier ce que l'app envoie. */
  readonly ecritures: { table: string; methode: string; requete: string; corps: unknown }[] = []

  /** Répond aux lectures d'une table. Sans réponse prévue, une table est vide. */
  table(nom: string, gestionnaire: GestionnaireTable) {
    this.tables[nom] = gestionnaire
  }

  /** Remplace la réponse d'une RPC pour ce test. */
  reponse(nom: string, gestionnaire: Gestionnaire) {
    this.gestionnaires[nom] = gestionnaire
  }

  appelsDe(nom: string) {
    return this.appels.filter((a) => a.nom === nom)
  }

  traiter(chemin: string, corps: unknown, methode = 'POST', requete = '', accept = ''): Reponse {
    const rpc = chemin.match(/\/rest\/v1\/rpc\/([a-z_]+)/)?.[1]
    const nom = rpc ?? chemin
    this.appels.push({ nom, corps })
    if (rpc && this.gestionnaires[rpc]) return this.gestionnaires[rpc](corps)
    const table = chemin.match(/\/rest\/v1\/([a-z_]+)$/)?.[1]
    if (table) {
      if (methode !== 'GET') this.ecritures.push({ table, methode, requete, corps })
      if (methode === 'OPTIONS') return { status: 204 }
      const rep = this.tables[table]?.({ methode, requete, corps }) ?? { body: methode === 'GET' ? [] : undefined }
      const liste = Array.isArray(rep.body)
      // .single() demande un objet, pas une liste
      if (liste && accept.includes('vnd.pgrst.object')) {
        return (rep.body as unknown[]).length ? { ...rep, body: (rep.body as unknown[])[0] } : { status: 406, body: {} }
      }
      return rep
    }
    // Session admin : personne n'est connecté
    if (chemin.startsWith('/auth/v1/token')) return { status: 400, body: { message: 'Invalid login credentials' } }
    if (chemin.startsWith('/auth/v1/')) return { status: 401, body: { message: 'not signed in' } }
    return { body: [] }
  }
}

export const test = base.extend<{ base: FausseBase }>({
  base: [
    async ({ context }, use) => {
      const fausse = new FausseBase()
      // context.route : intercepte aussi ce qui passe par le service worker
      await context.route(/^https:\/\/[^/]+\.supabase\.co\//, async (route) => {
        const req = route.request()
        let corps: unknown = null
        try {
          corps = req.postDataJSON()
        } catch {
          corps = req.postData()
        }
        const url = new URL(req.url())
        const { status = 200, body } = fausse.traiter(
          url.pathname,
          corps,
          req.method(),
          url.search.slice(1),
          req.headers()['accept'] ?? '',
        )
        await route.fulfill({
          status,
          contentType: 'application/json',
          headers: {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': '*',
          },
          body: body === undefined ? '' : JSON.stringify(body),
        })
      })
      await use(fausse)
    },
    { auto: true },
  ],
})

export { expect }

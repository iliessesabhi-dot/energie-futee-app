// Edge function « staff-accounts » : création de comptes back-office avec mot de passe provisoire,
// sans aucun e-mail. Seule porte d'écriture côté Auth : la clé service_role reste ici (variable
// SUPABASE_SERVICE_ROLE_KEY fournie par Supabase à toute fonction), jamais dans le navigateur.
//
//   POST { action: 'create', email, password, display_name?, role, partner_id? }
//   POST { action: 'reset',  user_id, password }   (mot de passe oublié : nouveau provisoire)
//
// Règles : appelant = admin association connecté, qui a déjà changé son mot de passe provisoire.
// Un admin crée des partenaires ; seul le super-admin crée des admins association.
// Le compte reçoit app_metadata.must_change_password = true : la base (RLS) et l'app l'obligent
// à choisir son mot de passe à la première connexion (voir migration 20261207000300).
import { createClient } from 'npm:@supabase/supabase-js@2'

const MIN_PASSWORD = 10
const MAX_PASSWORD = 72
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

function checkPassword(p: unknown): string {
  if (typeof p !== 'string' || p.length < MIN_PASSWORD) {
    throw new HttpError(400, `Le mot de passe doit faire au moins ${MIN_PASSWORD} caractères.`)
  }
  if (p.length > MAX_PASSWORD) throw new HttpError(400, `Le mot de passe fait au plus ${MAX_PASSWORD} caractères.`)
  return p
}

// Pose un mot de passe provisoire. Deux étapes : le drapeau est d'abord mis à false, pour que le trigger
// clear_password_change_flag ne prenne pas ce reset pour un changement fait par la personne elle-même.
async function setProvisionalPassword(admin: ReturnType<typeof createClient>, userId: string, password: string) {
  const step1 = await admin.auth.admin.updateUserById(userId, { app_metadata: { must_change_password: false } })
  if (step1.error) throw new HttpError(500, 'Réinitialisation impossible. Réessayez.')
  const step2 = await admin.auth.admin.updateUserById(userId, {
    password,
    app_metadata: { must_change_password: true },
  })
  if (step2.error) throw new HttpError(500, 'Réinitialisation impossible. Réessayez.')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'Méthode non autorisée.')
    const url = Deno.env.get('SUPABASE_URL')!
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // 1. Qui appelle ? Le jeton est vérifié par Supabase Auth, pas lu à la main.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: auth, error: authError } = await admin.auth.getUser(token)
    if (authError || !auth.user) throw new HttpError(401, 'Connexion requise.')
    if (auth.user.app_metadata?.must_change_password === true) {
      throw new HttpError(403, 'Changez d’abord votre mot de passe provisoire.')
    }
    const { data: me } = await admin
      .from('staff')
      .select('user_id, role, is_superadmin')
      .eq('user_id', auth.user.id)
      .maybeSingle()
    if (!me || me.role !== 'association') throw new HttpError(403, 'Réservé aux admins de l’association.')

    const body = await req.json().catch(() => ({}))

    if (body.action === 'create') {
      const email = String(body.email ?? '')
        .trim()
        .toLowerCase()
      const role = body.role
      const password = checkPassword(body.password)
      const displayName =
        String(body.display_name ?? '')
          .trim()
          .slice(0, 80) || null
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Adresse e-mail invalide.')
      if (role !== 'association' && role !== 'partner') throw new HttpError(400, 'Profil inconnu.')
      if (role === 'association' && !me.is_superadmin) {
        throw new HttpError(403, 'Seul le super-admin crée un compte admin association.')
      }
      let partnerId: string | null = null
      if (role === 'partner') {
        partnerId = String(body.partner_id ?? '')
        const { data: partner } = await admin.from('partners').select('id').eq('id', partnerId).maybeSingle()
        if (!partner) throw new HttpError(400, 'Structure introuvable.')
      }

      const { data: already } = await admin.from('staff').select('user_id').eq('email', email).maybeSingle()
      if (already) throw new HttpError(409, 'Un compte existe déjà avec cette adresse.')

      // 1. Le compte Auth (e-mail confirmé d'office : aucun e-mail envoyé).
      let userId: string
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { must_change_password: true },
      })
      if (created?.user) {
        userId = created.user.id
      } else if (/already|registered|exists/i.test(createError?.message ?? '')) {
        // Adresse déjà connue de Supabase Auth, mais sans accès back-office (accès retiré, ou ancien lien e-mail) :
        // on la réactive avec le nouveau mot de passe provisoire.
        const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 })
        const existing = list?.users.find((u) => u.email?.toLowerCase() === email)
        if (!existing) throw new HttpError(500, 'Création impossible. Réessayez.')
        userId = existing.id
        await setProvisionalPassword(admin, userId, password)
      } else {
        throw new HttpError(500, 'Création impossible. Réessayez.')
      }

      // 2. L'invitation porte le profil : le trigger staff_invites_apply crée la ligne staff
      //    (le compte existe déjà, donc rattachement immédiat).
      const { error: inviteError } = await admin.from('staff_invites').upsert({
        email,
        role,
        partner_id: partnerId,
        is_superadmin: false,
        display_name: displayName,
        invited_by: me.user_id,
        accepted_at: null,
      })
      if (inviteError) {
        if (created?.user) await admin.auth.admin.deleteUser(userId)
        throw new HttpError(500, 'Création impossible. Réessayez.')
      }
      return json({ ok: true, user_id: userId })
    }

    if (body.action === 'reset') {
      const password = checkPassword(body.password)
      const userId = String(body.user_id ?? '')
      if (userId === me.user_id)
        throw new HttpError(400, 'Pour votre propre mot de passe, utilisez « Changer mon mot de passe ».')
      const { data: target } = await admin
        .from('staff')
        .select('user_id, role, is_superadmin')
        .eq('user_id', userId)
        .maybeSingle()
      if (!target) throw new HttpError(404, 'Compte introuvable.')
      if (target.is_superadmin || (target.role === 'association' && !me.is_superadmin)) {
        throw new HttpError(403, 'Vous ne pouvez pas modifier ce compte.')
      }
      await setProvisionalPassword(admin, userId, password)
      return json({ ok: true })
    }

    throw new HttpError(400, 'Action inconnue.')
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status)
    console.error(err)
    return json({ error: 'Erreur du serveur.' }, 500)
  }
})

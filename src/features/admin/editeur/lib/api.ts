// Accès à la base pour l'éditeur (lot E). Les droits sont vérifiés par la base (RLS) :
// un compte partenaire ne peut rien écrire ici, même en appelant ces fonctions.
import { supabase } from '../../../../lib/supabase'
import type { Json } from '../../../../types/db'
import type {
  I18nText,
  Partner,
  PartnerContact,
  QuestionOption,
  QuestionnaireStatus,
  QuestionType,
  StaffInvite,
  StaffMember,
  StaffRole,
} from '../../../../types/domain'
import { errorMessage } from './rules'

export interface QuestionnaireRow {
  id: string
  partner_id: string | null
  title: string
  status: QuestionnaireStatus
  opens_on: string | null
  closes_on: string | null
  updated_at: string
}

export interface EditorQuestion {
  id: string
  questionnaire_id: string
  position: number
  type: QuestionType
  label: I18nText
  help: I18nText | null
  options: QuestionOption[]
  required: boolean
  active: boolean
  max_length: number
  replaces_question_id: string | null
  /** Nombre de réponses reçues : au-dessus de 0, la question garde son sens */
  answers: number
}

export type QuestionValues = Pick<EditorQuestion, 'type' | 'label' | 'help' | 'options' | 'required' | 'max_length'>

export interface InviteRow extends StaffInvite {
  created_at: string
}

/** Lève une erreur lisible en français si Supabase renvoie une erreur. */
function ok<T>(res: { data: T; error: { message?: string; code?: string } | null }): T {
  if (res.error) throw new Error(errorMessage(res.error))
  return res.data
}

/** Liste renvoyée par Supabase (jamais null). */
function list<T>(res: { data: T[] | null; error: { message?: string; code?: string } | null }): T[] {
  return ok(res) ?? []
}

// ---------------------------------------------------------------- Questionnaires

export async function listQuestionnaires(): Promise<QuestionnaireRow[]> {
  return list(
    await supabase
      .from('questionnaires')
      .select('id, partner_id, title, status, opens_on, closes_on, updated_at')
      .order('updated_at', { ascending: false }),
  )
}

export async function getQuestionnaire(id: string): Promise<QuestionnaireRow | null> {
  return ok(
    await supabase
      .from('questionnaires')
      .select('id, partner_id, title, status, opens_on, closes_on, updated_at')
      .eq('id', id)
      .maybeSingle(),
  )
}

export async function createQuestionnaire(title: string, partner_id: string | null): Promise<string> {
  const row = ok(await supabase.from('questionnaires').insert({ title, partner_id }).select('id').single())
  if (!row) throw new Error('Questionnaire non créé.')
  return row.id
}

export async function updateQuestionnaire(
  id: string,
  patch: Partial<Pick<QuestionnaireRow, 'title' | 'partner_id' | 'status' | 'opens_on' | 'closes_on'>>,
) {
  ok(await supabase.from('questionnaires').update(patch).eq('id', id))
}

/**
 * Publie un questionnaire. Les autres questionnaires publiés pour la même cible
 * (même partenaire, ou « tous ») sont fermés : un seul questionnaire en ligne par cible.
 */
export async function publishQuestionnaire(q: Pick<QuestionnaireRow, 'id' | 'partner_id'>) {
  let others = supabase.from('questionnaires').update({ status: 'closed' }).eq('status', 'published').neq('id', q.id)
  others = q.partner_id ? others.eq('partner_id', q.partner_id) : others.is('partner_id', null)
  ok(await others)
  ok(await supabase.from('questionnaires').update({ status: 'published' }).eq('id', q.id))
}

// ---------------------------------------------------------------- Questions

export async function listQuestions(questionnaireId: string): Promise<EditorQuestion[]> {
  const rows = list(
    await supabase
      .from('questions')
      .select(
        'id, questionnaire_id, position, type, label, help, options, required, active, max_length, replaces_question_id, created_at',
      )
      .eq('questionnaire_id', questionnaireId)
      .order('position')
      .order('created_at'),
  )
  const counts = new Map<string, number>()
  if (rows.length) {
    // Pilote : quelques centaines de réponses au plus, on compte côté navigateur.
    const answers = list(
      await supabase
        .from('answers')
        .select('question_id')
        .in(
          'question_id',
          rows.map((r) => r.id),
        ),
    )
    for (const a of answers) counts.set(a.question_id, (counts.get(a.question_id) ?? 0) + 1)
  }
  return rows.map((r) => ({
    id: r.id,
    questionnaire_id: r.questionnaire_id,
    position: r.position,
    type: r.type,
    label: r.label as unknown as I18nText,
    help: (r.help as unknown as I18nText | null) ?? null,
    options: (r.options as unknown as QuestionOption[]) ?? [],
    required: r.required,
    active: r.active,
    max_length: r.max_length,
    replaces_question_id: r.replaces_question_id,
    answers: counts.get(r.id) ?? 0,
  }))
}

const toDb = (v: QuestionValues) => ({
  type: v.type,
  label: v.label as unknown as Json,
  help: v.help as unknown as Json,
  options: v.options as unknown as Json,
  required: v.required,
  max_length: v.max_length,
})

export async function createQuestion(questionnaireId: string, position: number, v: QuestionValues) {
  ok(await supabase.from('questions').insert({ questionnaire_id: questionnaireId, position, ...toDb(v) }))
}

export async function updateQuestion(id: string, v: QuestionValues) {
  ok(await supabase.from('questions').update(toDb(v)).eq('id', id))
}

/**
 * Remplace une question qui a des réponses : la nouvelle prend sa place (même position)
 * et garde le lien vers l'ancienne (replaces_question_id) ; l'ancienne est désactivée, ses réponses restent.
 */
export async function replaceQuestion(old: EditorQuestion, v: QuestionValues) {
  ok(
    await supabase.from('questions').insert({
      questionnaire_id: old.questionnaire_id,
      position: old.position,
      replaces_question_id: old.id,
      ...toDb(v),
    }),
  )
  ok(await supabase.from('questions').update({ active: false }).eq('id', old.id))
}

export async function setQuestionActive(id: string, active: boolean) {
  ok(await supabase.from('questions').update({ active }).eq('id', id))
}

/** Suppression : seulement une question sans réponse (la base refuse sinon). */
export async function deleteQuestion(id: string) {
  ok(await supabase.from('questions').delete().eq('id', id))
}

export async function savePositions(changes: { id: string; position: number }[]) {
  for (const c of changes) ok(await supabase.from('questions').update({ position: c.position }).eq('id', c.id))
}

// ---------------------------------------------------------------- Partenaires

export async function listPartners(): Promise<(Partner & PartnerContact)[]> {
  const rows = list(
    await supabase
      .from('partners')
      .select('id, code, name, active, contact_phone, contact_hours, contact_place')
      .order('name'),
  )
  return rows.map((r) => ({ ...r, contact_hours: r.contact_hours as unknown as I18nText | null }))
}

/** Contact montré aux familles (téléphone, horaires, lieu). Association seulement (RLS). */
export async function updatePartnerContact(id: string, c: PartnerContact) {
  ok(
    await supabase
      .from('partners')
      .update({
        contact_phone: c.contact_phone,
        contact_hours: c.contact_hours as unknown as Json,
        contact_place: c.contact_place,
      })
      .eq('id', id),
  )
}

export async function createPartner(name: string, code: string) {
  ok(await supabase.from('partners').insert({ name: name.trim(), code }))
}

export async function updatePartner(id: string, patch: Partial<Pick<Partner, 'name' | 'active'>>) {
  ok(await supabase.from('partners').update(patch).eq('id', id))
}

// ---------------------------------------------------------------- Comptes

export async function listStaff(): Promise<StaffMember[]> {
  return list(
    await supabase
      .from('staff')
      .select('user_id, email, role, partner_id, is_superadmin, display_name')
      .order('role')
      .order('email'),
  )
}

export async function listPendingInvites(): Promise<InviteRow[]> {
  return list(
    await supabase
      .from('staff_invites')
      .select('email, role, partner_id, is_superadmin, display_name, accepted_at, created_at')
      .is('accepted_at', null)
      .order('created_at', { ascending: false }),
  )
}

/** Appelle la fonction serveur « staff-accounts » (clé service_role côté Supabase, jamais dans le navigateur). */
async function callStaffAccounts(body: Record<string, unknown>): Promise<void> {
  const { error } = await supabase.functions.invoke('staff-accounts', { body })
  if (!error) return
  const context = (error as { context?: unknown }).context
  if (context instanceof Response) {
    const detail = (await context.json().catch(() => null)) as { error?: string } | null
    if (detail?.error) throw new Error(detail.error)
  }
  throw new Error('Le serveur ne répond pas. Réessayez dans un instant.')
}

/**
 * Crée le compte avec un mot de passe provisoire, sans e-mail. L'admin transmet lui-même
 * l'adresse et le mot de passe ; la personne devra en choisir un autre à sa première connexion.
 */
export async function createStaffAccount(v: {
  email: string
  display_name: string | null
  role: StaffRole
  partner_id: string | null
  password: string
}) {
  await callStaffAccounts({ action: 'create', ...v })
}

/** Mot de passe oublié : nouveau mot de passe provisoire, à changer à la prochaine connexion. */
export async function resetStaffPassword(userId: string, password: string) {
  await callStaffAccounts({ action: 'reset', user_id: userId, password })
}

export async function deleteInvite(email: string) {
  ok(await supabase.from('staff_invites').delete().eq('email', email))
}

/** Retire l'accès au back-office : supprime la ligne staff et l'invitation (pour pouvoir réinviter). */
export async function removeStaff(member: Pick<StaffMember, 'user_id' | 'email'>) {
  ok(await supabase.from('staff').delete().eq('user_id', member.user_id))
  ok(await supabase.from('staff_invites').delete().eq('email', member.email))
}

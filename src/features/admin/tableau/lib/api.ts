// Lectures en base du tableau de bord. Les règles RLS décident de ce que chaque compte voit :
// un compte partenaire n'a que partner_stats (agrégés, seuil de 5 réponses) et le nom de sa structure.
import { supabase } from '../../../../lib/supabase'
import { faq, getFaqNode } from '../../../../lib/content'
import type { I18nText, Partner, PartnerStats, QuestionOption, StaffMember } from '../../../../types/domain'
import type { AnswerRow, ResponseRow } from './exportSheets'
import { isUnresolved, UNRESOLVED_SUFFIX, type AppEventRow, type QuestionMeta } from './stats'

const PAGE = 1000

/** Lit toutes les pages d'une requête (Supabase renvoie 1000 lignes au plus par appel). */
async function allPages<T>(
  run: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await run(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    out.push(...(data ?? []))
    if (!data || data.length < PAGE) return out
  }
}

export async function fetchMyStaff(userId: string): Promise<StaffMember | null> {
  const { data, error } = await supabase
    .from('staff')
    .select('user_id, email, role, partner_id, is_superadmin, display_name')
    .eq('user_id', userId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data
}

export async function fetchPartners(): Promise<Partner[]> {
  const { data, error } = await supabase.from('partners').select('id, code, name, active').order('name')
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function fetchStats(partnerId: string | null, from: string | null, to: string | null) {
  const { data, error } = await supabase.rpc('partner_stats', {
    p_partner_id: partnerId,
    p_from: from,
    p_to: to,
  })
  if (error) throw new Error(error.message)
  return data as unknown as PartnerStats
}

/** Libellés des options. Un partenaire ne lit que les questions actives d'un questionnaire publié. */
export async function fetchQuestionMetas(ids: string[]): Promise<QuestionMeta[]> {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from('questions')
    .select('id, type, label, options, position, active, questionnaire_id')
    .in('id', ids)
  if (error) throw new Error(error.message)
  return (data ?? []).map((q) => ({
    ...q,
    label: q.label as unknown as I18nText,
    options: (Array.isArray(q.options) ? q.options : []) as unknown as QuestionOption[],
  }))
}

interface Scope {
  partnerId: string | null
  from: string | null
  to: string | null
}

/** Réponses détaillées (association seulement : la RLS renvoie zéro ligne à un partenaire). */
export async function fetchResponses({ partnerId, from, to }: Scope): Promise<ResponseRow[]> {
  return allPages<ResponseRow>((a, b) => {
    let q = supabase.from('responses').select('id, questionnaire_id, partner_id, lang, housing, heating, submitted_on')
    if (partnerId) q = q.eq('partner_id', partnerId)
    if (from) q = q.gte('submitted_on', from)
    if (to) q = q.lte('submitted_on', to)
    return q.order('submitted_on').order('id').range(a, b)
  })
}

export async function fetchAnswers(responseIds: string[]): Promise<AnswerRow[]> {
  const out: AnswerRow[] = []
  // Par paquets : la liste d'ids part dans l'URL
  for (let i = 0; i < responseIds.length; i += 150) {
    const ids = responseIds.slice(i, i + 150)
    out.push(
      ...(await allPages<AnswerRow>((a, b) =>
        supabase
          .from('answers')
          .select('response_id, question_id, value')
          .in('response_id', ids)
          .order('id')
          .range(a, b),
      )),
    )
  }
  return out
}

export async function fetchAllQuestions(): Promise<QuestionMeta[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, type, label, options, position, active, questionnaire_id')
    .order('position')
  if (error) throw new Error(error.message)
  return (data ?? []).map((q) => ({
    ...q,
    label: q.label as unknown as I18nText,
    options: (Array.isArray(q.options) ? q.options : []) as unknown as QuestionOption[],
  }))
}

export async function fetchQuestionnaires(): Promise<{ id: string; title: string }[]> {
  const { data, error } = await supabase.from('questionnaires').select('id, title')
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function fetchFaqViews({ partnerId, from, to }: Scope): Promise<{ faq_node_id: string }[]> {
  return allPages<{ faq_node_id: string }>((a, b) => {
    let q = supabase.from('faq_views').select('faq_node_id')
    if (partnerId) q = q.eq('partner_id', partnerId)
    if (from) q = q.gte('viewed_on', from)
    if (to) q = q.lte('viewed_on', to)
    return q.order('id').range(a, b)
  })
}

/** Compteurs de parcours (association seulement : la RLS renvoie zéro ligne à un partenaire). Aucun identifiant. */
export async function fetchAppEvents({ partnerId, from, to }: Scope): Promise<AppEventRow[]> {
  return allPages<AppEventRow>((a, b) => {
    let q = supabase.from('app_events').select('event, equipment, happened_on')
    if (partnerId) q = q.eq('partner_id', partnerId)
    if (from) q = q.gte('happened_on', from)
    if (to) q = q.lte('happened_on', to)
    return q.order('id').range(a, b)
  })
}

const entryLabel = (entryId: string) => faq.entries.find((e) => e.id === entryId)?.label.fr

/**
 * Libellé lisible d'un nœud de FAQ, précédé de son entrée (« Robinet · Où se trouve le problème ? »).
 * « <entrée>.non-regle » donne le nom de l'entrée. Repli sur l'identifiant.
 */
export function faqLabel(id: string): string {
  if (isUnresolved(id)) {
    const entryId = id.slice(0, -UNRESOLVED_SUFFIX.length)
    return entryLabel(entryId) ?? entryId
  }
  const n = getFaqNode(id)
  if (!n) return id
  const text = n.kind === 'question' ? n.text.fr : n.title.fr
  const entry = entryLabel(id.split('.')[0])
  return entry ? `${entry} · ${text}` : text
}

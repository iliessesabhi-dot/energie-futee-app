// Mise en forme des chiffres renvoyés par partner_stats, pour l'écran, le bilan PDF et l'export Excel.
import {
  HOUSING_SIZES,
  LANGS,
  type I18nText,
  type PartnerStats,
  type QuestionOption,
  type QuestionType,
} from '../../../../types/domain'
import { FACES3_ORDER, fr, housingLabel, langLabel, pct, valueLabel } from './labels'

/** Ce qu'on sait d'une question en plus des stats (libellés des options) */
export interface QuestionMeta {
  id: string
  type: QuestionType
  label: I18nText
  options: QuestionOption[]
  position: number
  active: boolean
  questionnaire_id: string
}

export interface Bar {
  key: string
  label: string
  count: number
  /** Pourcentage du total de la question */
  pct: number
}

export interface QuestionBlock {
  id: string
  type: QuestionType
  label: string
  active: boolean
  answered: number
  bars: Bar[]
  /** Choix multiples : le total des pourcentages dépasse 100 % */
  multiple: boolean
}

/** Répartition par logement, dans l'ordre T1 → T4+, puis « non précisé ». */
export function housingBars(stats: PartnerStats): Bar[] {
  const by = stats.by_housing ?? {}
  return [...HOUSING_SIZES, 'unknown' as const]
    .map((h) => ({ key: h, label: housingLabel(h), count: by[h] ?? 0, pct: pct(by[h] ?? 0, stats.total) }))
    .filter((b) => b.count > 0 || b.key !== 'unknown')
}

/** Répartition par langue, de la plus utilisée à la moins utilisée (langues sans réponse masquées). */
export function langBars(stats: PartnerStats): Bar[] {
  const by = stats.by_lang ?? {}
  return LANGS.map((l) => ({ key: l, label: langLabel(l), count: by[l] ?? 0, pct: pct(by[l] ?? 0, stats.total) }))
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count)
}

/**
 * Blocs de questions. Les options gardent l'ordre de l'éditeur ; une valeur reçue mais absente des
 * options (option retirée d'une question sans réponse, données anciennes) s'affiche à la fin.
 */
export function questionBlocks(stats: PartnerStats, metas: QuestionMeta[] = []): QuestionBlock[] {
  const byId = new Map(metas.map((m) => [m.id, m]))
  return (stats.questions ?? [])
    .filter((q) => q.type !== 'text')
    .map((q) => {
      const meta = byId.get(q.question_id)
      const options = meta?.options ?? []
      const order: string[] = q.type === 'faces3' ? [...FACES3_ORDER] : options.map((o) => o.value)
      const extra = Object.keys(q.counts).filter((k) => !order.includes(k))
      const bars = [...order, ...extra].map((v) => ({
        key: v,
        label: valueLabel(q.type, v, options),
        count: q.counts[v] ?? 0,
        pct: pct(q.counts[v] ?? 0, q.answered),
      }))
      return {
        id: q.question_id,
        type: q.type,
        label: fr(q.label),
        active: q.active,
        answered: q.answered,
        bars,
        multiple: q.type === 'multiple',
      }
    })
}

/** Nombre de vues par question de FAQ, de la plus vue à la moins vue. */
export function countFaqViews(rows: { faq_node_id: string }[], limit = 10): { id: string; count: number }[] {
  const m = new Map<string, number>()
  for (const r of rows) m.set(r.faq_node_id, (m.get(r.faq_node_id) ?? 0) + 1)
  return [...m.entries()]
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id))
    .slice(0, limit)
}

/** Clic « Mon problème n'est pas réglé » (lot B) : compté dans faq_views sous l'id <entrée>.non-regle */
export const UNRESOLVED_SUFFIX = '.non-regle'
export const isUnresolved = (id: string) => id.endsWith(UNRESOLVED_SUFFIX)

/** Sépare les vues de FAQ et les problèmes non réglés, chacun trié du plus fréquent au moins fréquent. */
export function splitFaqViews(rows: { faq_node_id: string }[], limit = 10) {
  return {
    top: countFaqViews(
      rows.filter((r) => !isUnresolved(r.faq_node_id)),
      limit,
    ),
    unresolved: countFaqViews(
      rows.filter((r) => isUnresolved(r.faq_node_id)),
      1000,
    ),
  }
}

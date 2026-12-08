// Mise en forme des chiffres renvoyés par partner_stats, pour l'écran, le bilan PDF et l'export Excel.
import { equipements } from '../../../../lib/content'
import {
  APP_EVENTS,
  HEATING_TYPES,
  HOUSING_SIZES,
  LANGS,
  type AppEvent,
  type EquipmentId,
  type I18nText,
  type PartnerStats,
  type QuestionOption,
  type QuestionType,
} from '../../../../types/domain'
import { FACES3_ORDER, fr, heatingLabel, housingLabel, langLabel, pct, valueLabel } from './labels'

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

/** Répartition par chauffage, dans l'ordre de l'accueil, puis « non renseigné » s'il y en a. */
export function heatingBars(stats: PartnerStats): Bar[] {
  const by = stats.by_heating ?? {}
  return [...HEATING_TYPES, 'unknown' as const]
    .map((h) => ({ key: h, label: heatingLabel(h), count: by[h] ?? 0, pct: pct(by[h] ?? 0, stats.total) }))
    .filter((b) => b.count > 0 || b.key !== 'unknown')
}

/**
 * Répartition par langue, de la plus utilisée à la moins utilisée (langues sans réponse masquées).
 * Les langues retirées de l'app (sq, de, ro) restent comptées pour les anciennes réponses.
 */
export function langBars(stats: PartnerStats): Bar[] {
  const by: Record<string, number | undefined> = stats.by_lang ?? {}
  const keys = [...LANGS, ...Object.keys(by).filter((k) => !(LANGS as readonly string[]).includes(k))]
  return keys
    .map((l) => ({ key: l, label: langLabel(l), count: by[l] ?? 0, pct: pct(by[l] ?? 0, stats.total) }))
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

// ---------------------------------------------------------------- Parcours dans l'app (table app_events)

export interface AppEventRow {
  event: AppEvent
  equipment: string | null
  /** Jour au format aaaa-mm-jj */
  happened_on: string
}

export interface JourneyStats {
  totals: Record<AppEvent, number>
  /** Dans l'ordre d'affichage des équipements */
  byEquipment: { id: EquipmentId; fiche_open: number; installed: number; uninstalled: number }[]
  /** Par semaine (lundi), de la plus ancienne à la plus récente */
  weeks: { week: string; installed: number; qr_kit: number }[]
}

/** Lundi (aaaa-mm-jj) de la semaine d'un jour aaaa-mm-jj. */
export function mondayOf(day: string): string {
  const d = new Date(`${day.slice(0, 10)}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return d.toISOString().slice(0, 10)
}

export function journeyStats(rows: AppEventRow[]): JourneyStats {
  const totals = Object.fromEntries(APP_EVENTS.map((e) => [e, 0])) as Record<AppEvent, number>
  const eq = new Map(equipements.map((e) => [e.id as string, { fiche_open: 0, installed: 0, uninstalled: 0 }]))
  const weeks = new Map<string, { installed: number; qr_kit: number }>()
  for (const r of rows) {
    totals[r.event] += 1
    const line = r.equipment ? eq.get(r.equipment) : undefined
    if (line && (r.event === 'fiche_open' || r.event === 'installed' || r.event === 'uninstalled')) line[r.event] += 1
    if (r.event === 'installed' || r.event === 'qr_kit') {
      const week = mondayOf(r.happened_on)
      const w = weeks.get(week) ?? { installed: 0, qr_kit: 0 }
      w[r.event] += 1
      weeks.set(week, w)
    }
  }
  return {
    totals,
    byEquipment: equipements.map((e) => ({ id: e.id, ...eq.get(e.id)! })),
    weeks: [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([week, w]) => ({ week, ...w })),
  }
}

/** Aucun événement dans la période : le panneau Parcours reste masqué. */
export const hasJourney = (j: JourneyStats | null | undefined): j is JourneyStats =>
  !!j && Object.values(j.totals).some((n) => n > 0)

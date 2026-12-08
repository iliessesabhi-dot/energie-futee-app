// Synthèse d'impact du bilan (cahier des charges V3, partie B) : taux de pose trié, freins, écogestes, confort.
// Calculée à partir de partner_stats et des questions du questionnaire « Bilan à 3 mois » (ids fixes,
// voir supabase/scripts/20261208_questionnaire_v3.sql). Si une question manque, son graphique ne s'affiche pas.
import type { PartnerStats } from '../../../../types/domain'
import { pct, valueLabel } from './labels'
import type { Bar, QuestionMeta } from './stats'

export const IMPACT_QUESTIONS = {
  pose: '00000000-0000-4000-c000-000000000001',
  freins: '00000000-0000-4000-c000-000000000008',
  gestes: '00000000-0000-4000-c000-000000000011',
  confort: '00000000-0000-4000-c000-000000000019',
} as const

/** Libellés courts pour les axes du radar (les libellés complets sont trop longs). */
const SHORT_GESTES: Record<string, string> = {
  eteint_bloc: 'Bloc éteint la nuit',
  surveille_19: '19 °C surveillé',
  douche_5min: 'Douche 5 min',
  aere_radiateur_coupe: 'Aération radiateur coupé',
  radiateurs_degages: 'Radiateurs dégagés',
}

export interface ImpactData {
  /** Taux de pose par équipement, du plus posé au moins posé ; % des personnes qui ont répondu */
  pose: { bars: Bar[]; answered: number } | null
  /** Causes de non-pose ; % du total des causes citées */
  freins: { bars: Bar[]; mentions: number } | null
  /** Écogestes adoptés ; % des personnes qui ont répondu */
  gestes: { bars: Bar[]; answered: number } | null
  /** Confort ressenti à 3 mois, dans l'ordre froid → chaud ; % des personnes qui ont répondu */
  confort: { bars: Bar[]; answered: number } | null
}

function find(stats: PartnerStats, metas: QuestionMeta[], id: string) {
  const q = (stats.questions ?? []).find((x) => x.question_id === id)
  if (!q || q.answered === 0) return null
  return { q, options: metas.find((m) => m.id === id)?.options ?? [] }
}

export function impactData(stats: PartnerStats, metas: QuestionMeta[] = []): ImpactData {
  const pose = find(stats, metas, IMPACT_QUESTIONS.pose)
  const freins = find(stats, metas, IMPACT_QUESTIONS.freins)
  const gestes = find(stats, metas, IMPACT_QUESTIONS.gestes)
  const confort = find(stats, metas, IMPACT_QUESTIONS.confort)

  const values = (f: NonNullable<ReturnType<typeof find>>, skip: string[]) => {
    const order = f.options.map((o) => o.value)
    const extra = Object.keys(f.q.counts).filter((k) => !order.includes(k))
    return [...order, ...extra].filter((v) => !skip.includes(v))
  }
  const bar = (f: NonNullable<ReturnType<typeof find>>, v: string, total: number, label?: string): Bar => ({
    key: v,
    label: label ?? valueLabel(f.q.type, v, f.options),
    count: f.q.counts[v] ?? 0,
    pct: pct(f.q.counts[v] ?? 0, total),
  })

  let freinsData: ImpactData['freins'] = null
  if (freins) {
    const keys = values(freins, ['tout_pose'])
    const mentions = keys.reduce((s, v) => s + (freins.q.counts[v] ?? 0), 0)
    if (mentions > 0)
      freinsData = {
        mentions,
        bars: keys
          .map((v) => bar(freins, v, mentions))
          .filter((b) => b.count > 0)
          .sort((a, b) => b.count - a.count),
      }
  }

  return {
    pose: pose && {
      answered: pose.q.answered,
      bars: values(pose, ['aucun'])
        .map((v) => bar(pose, v, pose.q.answered))
        .sort((a, b) => b.count - a.count),
    },
    freins: freinsData,
    gestes: gestes && {
      answered: gestes.q.answered,
      bars: values(gestes, ['autre']).map((v) => bar(gestes, v, gestes.q.answered, SHORT_GESTES[v])),
    },
    confort: confort && {
      answered: confort.q.answered,
      bars: values(confort, []).map((v) =>
        bar(
          confort,
          v,
          confort.q.answered,
          valueLabel(confort.q.type, v, confort.options).replace(/^\p{Extended_Pictographic}\s*/u, ''),
        ),
      ),
    },
  }
}

export const hasImpact = (d: ImpactData) => !!(d.pose || d.freins || d.gestes || d.confort)

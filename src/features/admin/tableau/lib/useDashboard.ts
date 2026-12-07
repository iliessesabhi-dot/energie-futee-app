import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { PartnerStats, StaffMember } from '../../../../types/domain'
import { fetchAppEvents, fetchFaqViews, fetchQuestionMetas, fetchStats } from './api'
import { dateRange, readFilters, writeFilters, type Filters } from './filters'
import { journeyStats, splitFaqViews, type JourneyStats, type QuestionMeta } from './stats'
import { useAsync } from './useAsync'

/** Filtres lus et écrits dans l'URL. Un compte partenaire est toujours limité à sa structure. */
export function useFilters(staff: StaffMember) {
  const [params, setParams] = useSearchParams()
  const filters = useMemo<Filters>(() => {
    const f = readFilters(params)
    return staff.role === 'partner' ? { ...f, partnerId: staff.partner_id } : f
  }, [params, staff])
  const setFilters = (f: Filters) => setParams(writeFilters(staff.role === 'partner' ? { ...f, partnerId: null } : f))
  const range = useMemo(() => dateRange(filters), [filters])
  return { filters, setFilters, range }
}

export interface DashboardData {
  stats: PartnerStats
  metas: QuestionMeta[]
  /** Association seulement */
  faq: { top: FaqCount[]; unresolved: FaqCount[] } | null
  /** Association seulement */
  journey: JourneyStats | null
}

export interface FaqCount {
  id: string
  count: number
}

export function useDashboard(staff: StaffMember, filters: Filters, range: { from: string | null; to: string | null }) {
  const isAssoc = staff.role === 'association'
  const { partnerId } = filters
  const { from, to } = range
  return useAsync<DashboardData>(JSON.stringify([isAssoc, partnerId, from, to]), async () => {
    const stats = await fetchStats(partnerId, from, to)
    const ids = (stats.questions ?? []).map((q) => q.question_id)
    const [metas, faqRows, eventRows] = await Promise.all([
      fetchQuestionMetas(ids),
      isAssoc ? fetchFaqViews({ partnerId, from, to }) : Promise.resolve(null),
      isAssoc ? fetchAppEvents({ partnerId, from, to }) : Promise.resolve(null),
    ])
    return {
      stats,
      metas,
      faq: faqRows ? splitFaqViews(faqRows) : null,
      journey: eventRows ? journeyStats(eventRows) : null,
    }
  })
}

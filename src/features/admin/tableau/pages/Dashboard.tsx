import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, Notice } from '../../../../ui'
import type { Partner, StaffMember } from '../../../../types/domain'
import { FilterBar } from '../components/FilterBar'
import { JourneyView } from '../components/JourneyView'
import { FaqView, StatsView } from '../components/StatsView'
import {
  faqLabel,
  fetchAllQuestions,
  fetchAppEvents,
  fetchAnswers,
  fetchFaqViews,
  fetchQuestionnaires,
  fetchResponses,
} from '../lib/api'
import { buildExportSheets } from '../lib/exportSheets'
import { isoDay, periodText, scopeText } from '../lib/filters'
import { countFaqViews, isUnresolved, journeyStats } from '../lib/stats'
import { useDashboard, useFilters } from '../lib/useDashboard'
import { downloadXlsx } from '../lib/xlsx'

export function Dashboard({ staff, partners }: { staff: StaffMember; partners: Partner[] }) {
  const isAssoc = staff.role === 'association'
  const { filters, setFilters, range } = useFilters(staff)
  const state = useDashboard(staff, filters, range)
  const [params] = useSearchParams()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const scope = scopeText(partners, filters.partnerId, range)

  async function exportExcel() {
    if (state.status !== 'ready') return
    setExporting(true)
    setExportError(null)
    try {
      const scopeArgs = { partnerId: filters.partnerId, ...range }
      const [responses, questions, questionnaires, faqRows, eventRows] = await Promise.all([
        fetchResponses(scopeArgs),
        fetchAllQuestions(),
        fetchQuestionnaires(),
        fetchFaqViews(scopeArgs),
        fetchAppEvents(scopeArgs),
      ])
      const answers = await fetchAnswers(responses.map((r) => r.id))
      const sheets = buildExportSheets({
        scope,
        generatedOn: new Date(),
        stats: state.data.stats,
        questions,
        responses,
        answers,
        partners,
        questionnaires,
        journey: journeyStats(eventRows),
        faq: countFaqViews(faqRows, 10000).map((f) => ({
          ...f,
          label: faqLabel(f.id),
          unresolved: isUnresolved(f.id),
        })),
      })
      downloadXlsx(`energie-futee-reponses-${isoDay(new Date())}.xlsx`, sheets)
    } catch (e) {
      setExportError((e as Error).message)
    } finally {
      setExporting(false)
    }
  }

  const query = params.toString()
  const canShow = state.status === 'ready' && !state.data.stats.below_threshold && state.data.stats.total > 0

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-bleu">Tableau de bord</h1>
          <p className="text-gris">{isAssoc ? scope : periodText(range)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAssoc && (
            <Button variant="secondary" onClick={exportExcel} disabled={!canShow || exporting}>
              {exporting ? 'Préparation…' : 'Export Excel'}
            </Button>
          )}
          {canShow ? (
            <Link
              to={`bilan${query ? `?${query}` : ''}`}
              className="inline-flex min-h-touch items-center rounded-md bg-orange-fonce px-5 text-lg font-semibold text-blanc hover:brightness-110"
            >
              Bilan PDF
            </Link>
          ) : null}
        </div>
      </div>

      <FilterBar filters={filters} onChange={setFilters} partners={isAssoc ? partners : undefined} />
      {exportError && (
        <Notice level="alert" title="Export impossible">
          {exportError}
        </Notice>
      )}

      {state.status === 'loading' && <p className="text-gris">Chargement des chiffres…</p>}
      {state.status === 'error' && (
        <Notice level="alert" title="Chiffres indisponibles">
          {state.message}
        </Notice>
      )}
      {state.status === 'ready' && (
        <>
          <StatsView stats={state.data.stats} metas={state.data.metas} />
          {state.data.faq && <FaqView faq={state.data.faq} />}
          {state.data.journey && <JourneyView journey={state.data.journey} />}
        </>
      )}
      <p className="text-sm text-gris">
        Réponses anonymes : la base ne garde ni nom, ni téléphone, ni heure d’envoi.
        {!isAssoc && ' Les remarques libres ne sont pas transmises aux partenaires.'}
      </p>
    </>
  )
}

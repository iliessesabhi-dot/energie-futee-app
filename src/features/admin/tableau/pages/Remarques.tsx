import { Notice } from '../../../../ui'
import type { Partner, StaffMember } from '../../../../types/domain'
import { FilterBar } from '../components/FilterBar'
import { fetchAllQuestions, fetchAnswers, fetchResponses } from '../lib/api'
import { periodText } from '../lib/filters'
import { fr, frDate, housingLabel, langLabel } from '../lib/labels'
import { useAsync } from '../lib/useAsync'
import { useFilters } from '../lib/useDashboard'

interface Remark {
  key: string
  day: string
  partner: string
  lang: string
  housing: string
  question: string
  text: string
}

/** Remarques libres (association seulement : les partenaires ne les voient pas, décision ouverte). */
export function Remarques({ staff, partners }: { staff: StaffMember; partners: Partner[] }) {
  const { filters, setFilters, range } = useFilters(staff)
  const { partnerId } = filters
  const { from, to } = range
  const isAssoc = staff.role === 'association'
  const state = useAsync<Remark[]>(
    isAssoc ? JSON.stringify([partnerId, from, to, partners.length]) : null,
    async () => {
      const [responses, questions] = await Promise.all([fetchResponses({ partnerId, from, to }), fetchAllQuestions()])
      const textQ = new Map(questions.filter((q) => q.type === 'text').map((q) => [q.id, q]))
      const byId = new Map(responses.map((r) => [r.id, r]))
      const partnerName = new Map(partners.map((p) => [p.id, p.name]))
      const answers = await fetchAnswers(responses.map((r) => r.id))
      return answers
        .filter((a) => textQ.has(a.question_id) && typeof a.value === 'string' && a.value.trim())
        .map((a) => {
          const r = byId.get(a.response_id)!
          return {
            key: `${a.response_id}:${a.question_id}`,
            day: r.submitted_on,
            partner: r.partner_id ? (partnerName.get(r.partner_id) ?? '') : 'Sans partenaire',
            lang: langLabel(r.lang),
            housing: housingLabel(r.housing),
            question: fr(textQ.get(a.question_id)!.label),
            text: String(a.value),
          }
        })
        .sort((x, y) => y.day.localeCompare(x.day))
    },
  )

  if (staff.role !== 'association') {
    return <Notice title="Accès réservé à l’association">Les remarques libres ne sont pas partagées.</Notice>
  }

  return (
    <>
      <div>
        <h1 className="text-xl font-bold text-bleu">Remarques libres</h1>
        <p className="text-gris">Visibles par l’association seulement, {periodText(range)}.</p>
      </div>
      <FilterBar filters={filters} onChange={setFilters} partners={partners} />
      {state.status === 'loading' && <p className="text-gris">Chargement…</p>}
      {state.status === 'error' && <Notice level="alert">{state.message}</Notice>}
      {state.status === 'ready' && state.data.length === 0 && (
        <p className="text-gris">Aucune remarque sur cette période.</p>
      )}
      {state.status === 'ready' && state.data.length > 0 && (
        <ul className="space-y-3">
          {state.data.map((r) => (
            <li key={r.key} className="rounded-lg border border-ligne bg-blanc p-4">
              <p className="whitespace-pre-line">{r.text}</p>
              <p className="mt-2 text-sm text-gris">
                {frDate(r.day)} · {r.partner} · {r.lang} · {r.housing} · {r.question}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

import type { Partner } from '../../../../types/domain'
import { PERIOD_LABELS, PERIODS, type Filters, type Period } from '../lib/filters'

const field = 'min-h-touch rounded-md border-2 border-ligne bg-blanc px-3 focus:border-bleu'

/** Filtres : partenaire (association seulement) et période. */
export function FilterBar({
  filters,
  onChange,
  partners,
}: {
  filters: Filters
  onChange: (f: Filters) => void
  /** Absent pour un compte partenaire : il ne voit que sa structure */
  partners?: Partner[]
}) {
  return (
    <form
      role="search"
      aria-label="Filtres"
      onSubmit={(e) => e.preventDefault()}
      className="flex flex-wrap items-end gap-4 rounded-lg border border-ligne bg-blanc p-4 print:hidden"
    >
      {partners && (
        <label className="flex flex-col">
          <span className="mb-1 text-sm font-semibold text-bleu">Partenaire</span>
          <select
            className={field}
            value={filters.partnerId ?? ''}
            onChange={(e) => onChange({ ...filters, partnerId: e.target.value || null })}
          >
            <option value="">Tous les partenaires</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.active ? '' : ' (inactif)'}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col">
        <span className="mb-1 text-sm font-semibold text-bleu">Période</span>
        <select
          className={field}
          value={filters.period}
          onChange={(e) => onChange({ ...filters, period: e.target.value as Period })}
        >
          {PERIODS.map((p) => (
            <option key={p} value={p}>
              {PERIOD_LABELS[p]}
            </option>
          ))}
        </select>
      </label>
      {filters.period === 'perso' && (
        <>
          <label className="flex flex-col">
            <span className="mb-1 text-sm font-semibold text-bleu">Du</span>
            <input
              type="date"
              className={field}
              value={filters.from ?? ''}
              onChange={(e) => onChange({ ...filters, from: e.target.value || null })}
            />
          </label>
          <label className="flex flex-col">
            <span className="mb-1 text-sm font-semibold text-bleu">Au</span>
            <input
              type="date"
              className={field}
              value={filters.to ?? ''}
              onChange={(e) => onChange({ ...filters, to: e.target.value || null })}
            />
          </label>
        </>
      )}
    </form>
  )
}

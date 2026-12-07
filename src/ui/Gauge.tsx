/**
 * Jauge « X posés sur 7 ». Accessible (role=progressbar, valeurs réelles).
 * `start` : étape déjà franchie au départ (« Kit reçu ») ; la barre part alors d'un premier pas rempli
 * plutôt que de zéro (proposition 4 : une tâche présentée comme commencée est plus souvent finie).
 */
export function Gauge({ value, max, label, start }: { value: number; max: number; label: string; start?: string }) {
  const steps = start ? max + 1 : max
  const done = Math.min(Math.max(value, 0), max) + (start ? 1 : 0)
  const pct = steps > 0 ? Math.round((done / steps) * 100) : 0
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm font-semibold text-bleu">
        <span>{label}</span>
        <bdi aria-hidden dir="ltr">
          {value} / {max}
        </bdi>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        className="h-2 overflow-hidden rounded-pill bg-ligne"
      >
        <div className="h-full rounded-pill bg-orange transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      {start && (
        <p className="mt-1 flex items-center gap-1 text-sm text-gris">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-4 text-ok"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          {start}
        </p>
      )}
    </div>
  )
}

/** Jauge « X posés sur 7 ». Accessible (role=progressbar). */
export function Gauge({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.round((Math.min(value, max) / max) * 100) : 0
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
        className="h-3 overflow-hidden rounded-pill bg-ligne"
      >
        <div className="h-full rounded-pill bg-orange transition-[width]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

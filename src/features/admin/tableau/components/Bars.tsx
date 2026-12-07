import type { ReactNode } from 'react'
import type { Bar } from '../lib/stats'

/** Liste de barres horizontales, lisible à l'écran et à l'impression (bilan PDF). */
export function BarList({ bars, label, count: countOnly }: { bars: Bar[]; label: string; count?: boolean }) {
  if (bars.length === 0) return <p className="text-gris">Aucune réponse.</p>
  return (
    <ul aria-label={label} className="space-y-2">
      {bars.map((b) => (
        <li key={b.key} className="break-inside-avoid">
          <div className="flex justify-between gap-3 text-sm">
            <span className="font-semibold">{b.label}</span>
            <span className="shrink-0 tabular-nums text-gris">
              {countOnly ? (
                <strong className="text-bleu">{b.count}</strong>
              ) : (
                <>
                  {b.count} · <strong className="text-bleu">{b.pct} %</strong>
                </>
              )}
            </span>
          </div>
          <div
            aria-hidden
            className="mt-1 h-2.5 overflow-hidden rounded-pill bg-ligne print:[print-color-adjust:exact]"
          >
            <div className="h-full rounded-pill bg-bleu" style={{ width: `${Math.min(100, b.pct)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid rounded-lg border border-ligne bg-blanc p-4 shadow-card print:shadow-none">
      <h3 className="font-bold text-bleu">{title}</h3>
      {note && <p className="text-sm text-gris">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  )
}

export function Tile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-lg border border-ligne bg-creme p-4 print:[print-color-adjust:exact]">
      <p className="text-2xl font-bold text-orange-fonce tabular-nums">{value}</p>
      <p className="text-sm font-semibold text-bleu">{label}</p>
    </div>
  )
}

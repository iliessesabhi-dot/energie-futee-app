// Synthèse d'impact (cahier des charges V3, cas 5, 6, 7 et 8) en SVG, sans bibliothèque graphique :
// lisible à l'écran et à l'impression (bilan PDF). Chaque graphique garde ses chiffres en clair à côté.
import type { Bar } from '../lib/stats'
import type { ImpactData } from '../lib/impact'
import { BarList, Panel } from './Bars'

/** Couleurs catégorielles, ordre fixe (vérifiées daltonisme, skill dataviz) ; la 4e est sous 3:1, d'où les chiffres en clair. */
const CATEGORICAL = ['#257de0', '#e2621b', '#00a88a', '#d99a00', '#e0679a', '#008a17']
/** Confort : froid → moyen → chaud */
const CONFORT_COLORS: Record<string, string> = { souvent_froid: '#b3362a', moyen: '#8a96a0', plus_chaud: '#2b7a57' }

function Legend({ bars, colors, of }: { bars: Bar[]; colors: string[]; of: string }) {
  return (
    <ul className="space-y-1 text-sm">
      {bars.map((b, i) => (
        <li key={b.key} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-3 shrink-0 rounded-sm print:[print-color-adjust:exact]"
            style={{ background: colors[i] }}
          />
          <span className="flex-1 font-semibold">{b.label}</span>
          <span className="tabular-nums text-gris">
            {b.count} · <strong className="text-bleu">{b.pct} %</strong>
          </span>
        </li>
      ))}
      <li className="sr-only">{of}</li>
    </ul>
  )
}

/** Anneau : parts d'un total, avec un filet blanc de 2 px entre les parts. */
function Donut({ bars, total, label }: { bars: Bar[]; total: number; label: string }) {
  const r = 40
  const c = 2 * Math.PI * r
  const gap = bars.length > 1 ? 2 : 0
  let offset = 0
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className="size-36 shrink-0 -rotate-90">
      {bars.map((b, i) => {
        const len = (b.count / total) * c
        const seg = (
          <circle
            key={b.key}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={CATEGORICAL[i % CATEGORICAL.length]}
            strokeWidth="16"
            strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`}
            strokeDashoffset={-offset}
            className="print:[print-color-adjust:exact]"
          >
            <title>{`${b.label} : ${b.count} (${b.pct} %)`}</title>
          </circle>
        )
        offset += len
        return seg
      })}
    </svg>
  )
}

/** Radar : un axe par geste, 0 au centre, 100 % au bord, anneaux à 25 / 50 / 75 / 100 %. */
function Radar({ bars, label }: { bars: Bar[]; label: string }) {
  const cx = 160
  const cy = 120
  const R = 80
  const n = bars.length
  const point = (i: number, v: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v] as const
  }
  const ring = (v: number) =>
    bars
      .map((_, i) => point(i, v))
      .map(([x, y]) => `${x},${y}`)
      .join(' ')
  const shape = bars
    .map((b, i) => point(i, b.pct / 100))
    .map(([x, y]) => `${x},${y}`)
    .join(' ')
  return (
    <svg viewBox="-70 0 460 250" role="img" aria-label={label} className="w-full max-w-lg">
      {[0.25, 0.5, 0.75, 1].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="var(--color-ligne)" strokeWidth="1" />
      ))}
      {bars.map((b, i) => {
        const [x, y] = point(i, 1)
        return <line key={b.key} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--color-ligne)" strokeWidth="1" />
      })}
      <polygon
        points={shape}
        fill="var(--color-bleu)"
        fillOpacity="0.15"
        stroke="var(--color-bleu)"
        strokeWidth="2"
        className="print:[print-color-adjust:exact]"
      />
      {bars.map((b, i) => {
        const [x, y] = point(i, b.pct / 100)
        const [lx, ly] = point(i, 1.18)
        const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end'
        return (
          <g key={b.key}>
            <circle cx={x} cy={y} r="4" fill="var(--color-bleu)" stroke="#fff" strokeWidth="2">
              <title>{`${b.label} : ${b.count} (${b.pct} %)`}</title>
            </circle>
            <text x={lx} y={ly - 6} textAnchor={anchor} fontSize="13" fill="var(--color-texte)">
              <tspan x={lx}>{b.label}</tspan>
              <tspan x={lx} dy="15" fontWeight="700" fill="var(--color-bleu)">{`${b.pct} %`}</tspan>
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** Barre empilée à 100 % (confort), avec un filet blanc entre les parts. */
function Stacked({ bars, label }: { bars: Bar[]; label: string }) {
  const total = bars.reduce((s, b) => s + b.count, 0)
  return (
    <div role="img" aria-label={label} className="flex h-6 gap-0.5 overflow-hidden rounded-sm">
      {bars
        .filter((b) => b.count > 0)
        .map((b) => (
          <div
            key={b.key}
            title={`${b.label} : ${b.count} (${b.pct} %)`}
            className="h-full print:[print-color-adjust:exact]"
            style={{ width: `${(b.count / total) * 100}%`, background: CONFORT_COLORS[b.key] ?? '#8a96a0' }}
          />
        ))}
    </div>
  )
}

const people = (n: number) => `${n} personne${n > 1 ? 's' : ''}`

export function ImpactView({ data }: { data: ImpactData }) {
  return (
    <>
      <h2 className="text-xl font-bold text-bleu">Synthèse d’impact</h2>
      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        {data.pose && (
          <Panel
            title="Taux de pose par équipement"
            note={`Du plus posé au moins posé · ${people(data.pose.answered)}`}
          >
            <BarList bars={data.pose.bars} label="Taux de pose par équipement" />
          </Panel>
        )}
        {data.freins && (
          <Panel
            title="Pourquoi un équipement n’est pas posé"
            note={`Part de chaque cause · ${data.freins.mentions} cause${data.freins.mentions > 1 ? 's' : ''} citée${data.freins.mentions > 1 ? 's' : ''}`}
          >
            <div className="flex flex-wrap items-center gap-4">
              <Donut bars={data.freins.bars} total={data.freins.mentions} label="Causes de non-pose" />
              <div className="min-w-48 flex-1">
                <Legend bars={data.freins.bars} colors={CATEGORICAL} of="Pourcentages du total des causes citées" />
              </div>
            </div>
          </Panel>
        )}
        {data.gestes && (
          <Panel
            title="Écogestes adoptés"
            note={`Part des personnes qui font chaque geste · ${people(data.gestes.answered)}`}
          >
            <Radar bars={data.gestes.bars} label="Écogestes adoptés, en pourcentage des personnes" />
          </Panel>
        )}
        {data.confort && (
          <Panel title="Confort ressenti à 3 mois" note={people(data.confort.answered)}>
            <div className="space-y-3">
              <Stacked bars={data.confort.bars} label="Confort ressenti à 3 mois" />
              <Legend
                bars={data.confort.bars}
                colors={data.confort.bars.map((b) => CONFORT_COLORS[b.key] ?? '#8a96a0')}
                of="Pourcentages des personnes qui ont répondu"
              />
            </div>
          </Panel>
        )}
      </div>
    </>
  )
}

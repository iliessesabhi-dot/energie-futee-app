// Filtres du tableau de bord, gardés dans l'URL (?partenaire=…&du=…&au=…) pour pouvoir partager un lien.

export const PERIODS = ['tout', '30j', '3m', '12m', 'perso'] as const
export type Period = (typeof PERIODS)[number]

export const PERIOD_LABELS: Record<Period, string> = {
  tout: 'Depuis le début',
  '30j': '30 derniers jours',
  '3m': '3 derniers mois',
  '12m': '12 derniers mois',
  perso: 'Dates choisies',
}

export interface Filters {
  /** Id du partenaire, null = tous (association seulement) */
  partnerId: string | null
  period: Period
  /** Dates ISO aaaa-mm-jj, utilisées si period = 'perso' */
  from: string | null
  to: string | null
}

export const DEFAULT_FILTERS: Filters = { partnerId: null, period: 'tout', from: null, to: null }

const ISO = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function readFilters(params: URLSearchParams): Filters {
  const p = params.get('periode')
  const period: Period = (PERIODS as readonly string[]).includes(p ?? '') ? (p as Period) : 'tout'
  const partner = params.get('partenaire')
  const from = params.get('du')
  const to = params.get('au')
  return {
    partnerId: partner && UUID.test(partner) ? partner : null,
    period,
    from: from && ISO.test(from) ? from : null,
    to: to && ISO.test(to) ? to : null,
  }
}

export function writeFilters(f: Filters): URLSearchParams {
  const p = new URLSearchParams()
  if (f.partnerId) p.set('partenaire', f.partnerId)
  if (f.period !== 'tout') p.set('periode', f.period)
  if (f.period === 'perso') {
    if (f.from) p.set('du', f.from)
    if (f.to) p.set('au', f.to)
  }
  return p
}

/** Dates réellement envoyées à la base (null = pas de borne). */
export function dateRange(f: Filters, today: Date = new Date()): { from: string | null; to: string | null } {
  const back = (months: number, days = 0) => {
    const d = new Date(today.getFullYear(), today.getMonth() - months, today.getDate() - days)
    return isoDay(d)
  }
  switch (f.period) {
    case '30j':
      return { from: back(0, 29), to: null }
    case '3m':
      return { from: back(3), to: null }
    case '12m':
      return { from: back(12), to: null }
    case 'perso': {
      // Dates inversées : on les remet dans l'ordre plutôt que d'afficher une erreur
      if (f.from && f.to && f.from > f.to) return { from: f.to, to: f.from }
      return { from: f.from, to: f.to }
    }
    default:
      return { from: null, to: null }
  }
}

/** Phrase de la période, pour le bilan et l'export : « du 01/09/2026 au 30/11/2026 » */
export function periodText(range: { from: string | null; to: string | null }): string {
  const f = (iso: string) => iso.split('-').reverse().join('/')
  if (range.from && range.to) return `du ${f(range.from)} au ${f(range.to)}`
  if (range.from) return `depuis le ${f(range.from)}`
  if (range.to) return `jusqu’au ${f(range.to)}`
  return 'depuis le début'
}

/** Phrase du périmètre : « CCAS de Mulhouse, depuis le 01/09/2026 » */
export function scopeText(
  partners: { id: string; name: string }[],
  partnerId: string | null,
  range: { from: string | null; to: string | null },
): string {
  const who = partnerId ? (partners.find((p) => p.id === partnerId)?.name ?? 'Partenaire') : 'Tous les partenaires'
  return `${who}, ${periodText(range)}`
}

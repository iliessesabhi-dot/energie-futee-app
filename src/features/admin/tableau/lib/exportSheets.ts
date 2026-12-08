// Contenu de l'export Excel de l'association : synthèse, une ligne par réponse, FAQ consultée.
// Aucune donnée personnelle : la base n'en contient pas (jour d'envoi seulement, pas d'heure).
import type { PartnerStats } from '../../../../types/domain'
import { getEquipment } from '../../../../lib/content'
import { EVENT_LABELS, fr, frDate, heatingLabel, housingLabel, langLabel, valueLabel } from './labels'
import {
  hasJourney,
  heatingBars,
  housingBars,
  langBars,
  questionBlocks,
  type JourneyStats,
  type QuestionMeta,
} from './stats'
import { buildCdcSheet } from './colonnesCdc'
import type { Cell, Sheet } from './xlsx'

export interface ResponseRow {
  id: string
  questionnaire_id: string
  partner_id: string | null
  lang: string
  housing: string | null
  heating: string | null
  submitted_on: string
}

export interface AnswerRow {
  response_id: string
  question_id: string
  value: unknown
}

export interface ExportInput {
  /** Phrase des filtres : « Tous les partenaires, depuis le début » */
  scope: string
  generatedOn: Date
  stats: PartnerStats
  questions: QuestionMeta[]
  responses: ResponseRow[]
  answers: AnswerRow[]
  partners: { id: string; name: string; code?: string }[]
  questionnaires: { id: string; title: string }[]
  /** Compteurs de parcours (association) ; sans événement, pas de feuille « Parcours » */
  journey?: JourneyStats | null
  faq: { id: string; label: string; count: number; unresolved: boolean }[]
}

/** Valeur lisible d'une réponse (options en toutes lettres, choix multiples séparés par « ; ») */
export function answerText(meta: QuestionMeta | undefined, value: unknown): string {
  if (value === null || value === undefined) return ''
  const type = meta?.type ?? 'text'
  const one = (v: unknown) => (meta ? valueLabel(type, String(v), meta.options) : String(v))
  if (Array.isArray(value)) return value.map(one).join(' ; ')
  if (type === 'text') return String(value)
  return one(value)
}

const parseDay = (iso: string): Date | string => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : iso
}

export function buildExportSheets(input: ExportInput): Sheet[] {
  const { stats } = input
  const partnerName = new Map(input.partners.map((p) => [p.id, p.name]))
  const qnTitle = new Map(input.questionnaires.map((q) => [q.id, q.title]))

  // ---------------------------------------------------------------- Synthèse
  const syn: Cell[][] = [
    ['Énergie Futée : réponses au questionnaire'],
    ['Périmètre', input.scope],
    ['Export du', frDate(input.generatedOn.toISOString().slice(0, 10))],
    ['Nombre de réponses', stats.total],
    [],
    ['Logement', 'Réponses', '%'],
    ...housingBars(stats).map((b) => [b.label, b.count, b.pct]),
    [],
    ['Chauffage', 'Réponses', '%'],
    ...heatingBars(stats).map((b) => [b.label, b.count, b.pct]),
    [],
    ['Langue', 'Réponses', '%'],
    ...langBars(stats).map((b) => [b.label, b.count, b.pct]),
  ]
  for (const q of questionBlocks(stats, input.questions)) {
    syn.push([], [q.label + (q.active ? '' : ' (désactivée)'), 'Réponses', '%'])
    syn.push(...q.bars.map((b) => [b.label, b.count, b.pct]))
    syn.push(['Personnes ayant répondu', q.answered, q.multiple ? 'plusieurs choix possibles' : ''])
  }

  // ---------------------------------------------------------------- Réponses (une ligne par réponse)
  const metaById = new Map(input.questions.map((q) => [q.id, q]))
  const usedIds = new Set(input.answers.map((a) => a.question_id))
  const cols = input.questions
    .filter((q) => usedIds.has(q.id))
    .sort((a, b) => a.questionnaire_id.localeCompare(b.questionnaire_id) || a.position - b.position)
  const byResponse = new Map<string, Map<string, unknown>>()
  for (const a of input.answers) {
    let m = byResponse.get(a.response_id)
    if (!m) byResponse.set(a.response_id, (m = new Map()))
    m.set(a.question_id, a.value)
  }
  const multiQn = new Set(input.responses.map((r) => r.questionnaire_id)).size > 1
  const header: Cell[] = [
    'Date',
    'Partenaire',
    ...(multiQn ? ['Questionnaire'] : []),
    'Langue',
    'Logement',
    'Chauffage',
    ...cols.map((c) => fr(c.label)),
  ]
  const sorted = [...input.responses].sort((a, b) => a.submitted_on.localeCompare(b.submitted_on))
  const rows: Cell[][] = sorted.map((r) => {
    const ans = byResponse.get(r.id)
    return [
      parseDay(r.submitted_on),
      r.partner_id ? (partnerName.get(r.partner_id) ?? '') : 'Sans partenaire',
      ...(multiQn ? [qnTitle.get(r.questionnaire_id) ?? ''] : []),
      langLabel(r.lang),
      housingLabel(r.housing),
      heatingLabel(r.heating),
      ...cols.map((c) => answerText(metaById.get(c.id), ans?.get(c.id))),
    ]
  })

  // ---------------------------------------------------------------- FAQ
  const faq: Cell[][] = [
    ['Dépannage', 'Type', 'Identifiant', 'Nombre'],
    ...input.faq.map((f) => [f.label, f.unresolved ? 'Problème non réglé' : 'Question consultée', f.id, f.count]),
  ]

  const sheets: Sheet[] = [
    { name: 'Synthèse', rows: syn, widths: [48, 22, 22] },
    {
      name: 'Réponses',
      rows: [header, ...rows],
      header: true,
      widths: [12, 22, ...(multiQn ? [22] : []), 16, 14, 24, ...cols.map((c) => (c.type === 'text' ? 50 : 30))],
    },
    { name: 'Dépannage', rows: faq, header: true, widths: [50, 20, 28, 10] },
  ]

  // ---------------------------------------------------------------- Parcours (association, s'il y a des événements)
  const j = input.journey
  if (hasJourney(j)) {
    const rows: Cell[][] = [
      ['Parcours dans l’app (compteur anonyme)', 'Nombre'],
      ...(Object.keys(EVENT_LABELS) as (keyof typeof EVENT_LABELS)[]).map((e) => [EVENT_LABELS[e], j.totals[e]]),
      [],
      ['Équipement', 'Fiches ouvertes', 'Poses cochées', 'Poses décochées'],
      ...j.byEquipment.map((e) => [getEquipment(e.id)?.title.fr ?? e.id, e.fiche_open, e.installed, e.uninstalled]),
      [],
      ['Semaine', 'Poses cochées', 'QR du kit scannés'],
      ...j.weeks.map((w) => [`Semaine du ${frDate(w.week)}`, w.installed, w.qr_kit]),
    ]
    sheets.push({ name: 'Parcours', rows, widths: [48, 18, 18, 18] })
  }
  // ---------------------------------------------------------------- Payload du cahier des charges V3 (16 colonnes)
  const cdc = buildCdcSheet({
    responses: input.responses,
    answers: input.answers,
    questions: input.questions,
    partners: input.partners,
  })
  if (cdc) sheets.push(cdc)
  return sheets
}

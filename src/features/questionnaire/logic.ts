// Lot C — logique du questionnaire public, sans React (testée dans logic.test.ts).
import { storage } from '../../lib/storage'
import {
  HOUSING_SIZES,
  type AnswerInput,
  type AnswerValue,
  type HousingSize,
  type PublicQuestionnaire,
  type Question,
  type SubmitError,
} from '../../types/domain'

/** Réponses en cours, par id de question. Rien n'est gardé sur le téléphone. */
export type Values = Record<string, AnswerValue | undefined>

const SUBMIT_ERRORS: readonly SubmitError[] = [
  'questionnaire_closed',
  'invalid_answers',
  'missing_required_answer',
  'unknown_question',
  'invalid_text',
  'invalid_faces3',
  'invalid_option',
]

/** Nombre d'ids gardés dans surveysSent (on ne garde que les plus récents). */
const MAX_SENT = 20

/** La question a-t-elle une réponse utilisable ? */
export function hasValue(question: Question, value: AnswerValue | undefined): boolean {
  if (value === undefined) return false
  if (question.type === 'multiple') return Array.isArray(value) && value.length > 0
  if (typeof value !== 'string') return false
  return question.type === 'text' ? value.trim().length > 0 : value.length > 0
}

/** On peut passer à la suite si la question est facultative ou si elle a une réponse. */
export function canGoNext(question: Question, value: AnswerValue | undefined): boolean {
  return !question.required || hasValue(question, value)
}

/** Valeur d'option qui ouvre le champ « Précisez » (cahier des charges V3 : « Autre : réponse libre »). */
export const OTHER_VALUE = 'autre'

/** Un écran du questionnaire : une question, et parfois son champ « Précisez ». */
export interface SurveyScreen {
  question: Question
  /** Question texte facultative affichée sous les choix quand « autre » est coché */
  detail?: Question
}

/**
 * Regroupe les questions en écrans. Une question texte facultative placée juste après une question à choix
 * qui a l'option « autre » devient son champ « Précisez » : même écran, visible seulement si « autre » est
 * coché. Rien à changer en base : dans l'éditeur, ce sont deux questions qui se suivent.
 */
export function toScreens(questions: Question[]): SurveyScreen[] {
  const screens: SurveyScreen[] = []
  for (const q of questions) {
    const prev = screens.at(-1)
    if (
      prev &&
      !prev.detail &&
      q.type === 'text' &&
      !q.required &&
      (prev.question.type === 'single' || prev.question.type === 'multiple') &&
      prev.question.options.some((o) => o.value === OTHER_VALUE)
    ) {
      prev.detail = q
    } else screens.push({ question: q })
  }
  return screens
}

/** « Autre » est-il choisi ? (le champ « Précisez » s'affiche alors) */
export function wantsDetail(value: AnswerValue | undefined): boolean {
  return Array.isArray(value) ? value.includes(OTHER_VALUE) : value === OTHER_VALUE
}

/**
 * Prépare p_answers pour submit_response : seulement les questions répondues, textes nettoyés.
 * Un « Précisez » n'est envoyé que si « autre » est encore coché.
 */
export function buildAnswers(questions: Question[], values: Values): AnswerInput[] {
  const hidden = new Set(
    toScreens(questions)
      .filter((s) => s.detail && !wantsDetail(values[s.question.id]))
      .map((s) => s.detail!.id),
  )
  const answers: AnswerInput[] = []
  for (const q of questions) {
    const v = values[q.id]
    if (hidden.has(q.id) || !hasValue(q, v)) continue
    if (q.type === 'text') answers.push({ question_id: q.id, value: (v as string).trim().slice(0, q.max_length) })
    else if (q.type === 'multiple') {
      const allowed = new Set(q.options.map((o) => o.value))
      answers.push({ question_id: q.id, value: (v as string[]).filter((x) => allowed.has(x)) })
    } else answers.push({ question_id: q.id, value: v as string })
  }
  return answers
}

/** Coche ou décoche une option d'une question à choix multiples, en gardant l'ordre des options. */
export function toggleOption(question: Question, current: AnswerValue | undefined, option: string): string[] {
  const set = new Set(Array.isArray(current) ? current : [])
  if (set.has(option)) set.delete(option)
  else set.add(option)
  return question.options.map((o) => o.value).filter((v) => set.has(v))
}

/** Taille du logement choisie à l'accueil (lot A), si elle est valide. */
export function readHousing(): HousingSize | null {
  const h = storage.get('housing')
  return (HOUSING_SIZES as readonly string[]).includes(h ?? '') ? (h as HousingSize) : null
}

/** Code partenaire lu dans un QR (/b/<code> ou /q/<code>), s'il y en a un. */
export function readPartner(): string | null {
  return storage.get('partner') || null
}

function sentIds(): string[] {
  const ids = storage.getJson<unknown>('surveysSent', [])
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []
}

/** Ce questionnaire a-t-il déjà été envoyé depuis ce téléphone ? */
export function hasSent(questionnaireId: string): boolean {
  return sentIds().includes(questionnaireId)
}

/** Retient sur le téléphone que ce questionnaire est envoyé (une seule réponse par téléphone). */
export function markSent(questionnaireId: string) {
  const ids = sentIds().filter((id) => id !== questionnaireId)
  ids.push(questionnaireId)
  storage.setJson('surveysSent', ids.slice(-MAX_SENT))
}

/** Valide la forme renvoyée par get_published_questionnaire. null si absent ou sans question. */
export function parseQuestionnaire(data: unknown): PublicQuestionnaire | null {
  if (!data || typeof data !== 'object') return null
  const q = data as Partial<PublicQuestionnaire>
  if (typeof q.id !== 'string' || !Array.isArray(q.questions)) return null
  const questions = q.questions.filter(
    (x): x is Question =>
      !!x && typeof x.id === 'string' && typeof x.label?.fr === 'string' && Array.isArray(x.options ?? []),
  )
  if (questions.length === 0) return null
  return {
    id: q.id,
    title: q.title ?? '',
    partner_id: q.partner_id ?? null,
    questions: [...questions].map((x) => ({ ...x, options: x.options ?? [] })).sort((a, b) => a.position - b.position),
  }
}

/** Code d'erreur de submit_response, ou 'network' pour une coupure ou une erreur inconnue. */
export function toSubmitError(error: unknown): SubmitError | 'network' {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : ''
  return SUBMIT_ERRORS.find((code) => message.includes(code)) ?? 'network'
}

// Libellés du back-office (en français seulement, voir AGENTS.md).
import { LANGUAGE_INFO } from '../../../../lib/languages'
import type {
  AppEvent,
  Faces3Value,
  HeatingType,
  HousingSize,
  I18nText,
  Lang,
  QuestionOption,
  QuestionType,
} from '../../../../types/domain'

export const HOUSING_LABELS: Record<HousingSize | 'unknown', string> = {
  t1: 'Studio / T1',
  t2_t3: 'T2 – T3',
  t4_plus: 'T4 et plus',
  unknown: 'Non précisé',
}

export const HEATING_LABELS: Record<HeatingType | 'unknown', string> = {
  electric: 'Radiateurs électriques',
  boiler: 'Chaudière individuelle',
  collective: 'Chauffage collectif',
  dont_know: 'Ne sait pas',
  unknown: 'Non renseigné',
}

/** Compteurs de parcours (table app_events) */
export const EVENT_LABELS: Record<AppEvent, string> = {
  qr_kit: 'QR du kit scannés',
  qr_survey: 'QR du questionnaire scannés',
  fiche_open: 'Fiches ouvertes',
  installed: 'Poses cochées',
  uninstalled: 'Poses décochées',
  survey_open: 'Questionnaires ouverts',
  survey_sent: 'Questionnaires envoyés',
}

export const FACES3_LABELS: Record<Faces3Value, string> = {
  good: 'Positif',
  neutral: 'Moyen',
  bad: 'Négatif',
}
export const FACES3_ORDER: Faces3Value[] = ['good', 'neutral', 'bad']

export const TYPE_LABELS: Record<QuestionType, string> = {
  single: 'Choix unique',
  multiple: 'Choix multiples',
  faces3: 'Échelle à 3 visages',
  text: 'Texte libre',
}

export function langLabel(lang: string): string {
  const info = LANGUAGE_INFO[lang as Lang]
  return info ? `${info.native} (${info.short})` : lang
}

export function housingLabel(h: string | null | undefined): string {
  return HOUSING_LABELS[(h ?? 'unknown') as HousingSize | 'unknown'] ?? h ?? HOUSING_LABELS.unknown
}

export function heatingLabel(h: string | null | undefined): string {
  return HEATING_LABELS[(h ?? 'unknown') as HeatingType | 'unknown'] ?? h ?? HEATING_LABELS.unknown
}

/** Libellé français d'un texte multilingue */
export const fr = (t: I18nText | null | undefined): string => t?.fr ?? ''

/** Libellé d'une valeur de réponse (option, visage). Repli sur la valeur brute. */
export function valueLabel(type: QuestionType, value: string, options: QuestionOption[] = []): string {
  if (type === 'faces3') return FACES3_LABELS[value as Faces3Value] ?? value
  const o = options.find((x) => x.value === value)
  return o ? fr(o.label) : value
}

/** Date ISO (aaaa-mm-jj) → jj/mm/aaaa */
export function frDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso
}

/** Pourcentage arrondi, « 0 % » si le total est nul */
export function pct(n: number, total: number): number {
  return total > 0 ? Math.round((n / total) * 100) : 0
}

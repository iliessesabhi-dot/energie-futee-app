// Feuille « Bilan 16 colonnes » : le payload du cahier des charges V3 (§ 4.2), une ligne par réponse.
// Les colonnes gardent les noms du cahier des charges ; les valeurs sont en toutes lettres.
// Le lien avec le questionnaire V3 se fait par les identifiants fixes de ses questions
// (supabase/scripts/20261208_questionnaire_v3.sql). Sans ces questions, la feuille n'existe pas.
// « Score_NPS » contient la recommandation Oui / Non (décision du 8 déc. 2026 : pas de note de 0 à 10).
// « Timestamp » est le jour d'envoi : la base ne garde pas l'heure, pour rester anonyme.
import { EQUIPMENT_IDS } from '../../../../types/domain'
import { housingLabel } from './labels'
import { answerText, type AnswerRow, type ResponseRow } from './exportSheets'
import type { QuestionMeta } from './stats'
import type { Cell, Sheet } from './xlsx'

const q = (n: number) => `00000000-0000-4000-c000-${String(n).padStart(12, '0')}`

/** Colonne du cahier des charges → question V3 (numéro de l'identifiant) */
const COLONNES: { nom: string; question: number }[] = [
  { nom: 'Liste_Equipements_Poses', question: 1 },
  { nom: 'Motif_Non_Pose', question: 8 },
  { nom: 'Note_Facilite', question: 10 },
  { nom: 'Liste_Ecogestes', question: 11 },
  { nom: 'Note_Courants_Air', question: 13 },
  { nom: 'Sensation_Confort', question: 19 },
  { nom: 'Note_Humidite', question: 14 },
  { nom: 'Perception_Facture', question: 15 },
  { nom: 'Aide_Sociale_Requise', question: 16 },
  { nom: 'Support_Prefere', question: 17 },
  { nom: 'Score_NPS', question: 7 },
  { nom: 'Commentaire_Libre', question: 4 },
]

export const ENTETE_CDC = [
  'Timestamp',
  'ID_Structure',
  'Typologie_Logement',
  'Liste_Equipements_Poses',
  'Taux_Pose',
  'Motif_Non_Pose',
  'Note_Facilite',
  'Liste_Ecogestes',
  'Note_Courants_Air',
  'Sensation_Confort',
  'Note_Humidite',
  'Perception_Facture',
  'Aide_Sociale_Requise',
  'Support_Prefere',
  'Score_NPS',
  'Commentaire_Libre',
]

const parseDay = (iso: string): Date | string => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : iso
}

/** « 5/7 » : équipements posés sur 7 ; vide si la question n'a pas de réponse. */
export function tauxPose(value: unknown): string {
  if (!Array.isArray(value)) return ''
  const poses = value.filter((v) => (EQUIPMENT_IDS as readonly string[]).includes(String(v)))
  return `${poses.length}/${EQUIPMENT_IDS.length}`
}

export function buildCdcSheet(input: {
  responses: ResponseRow[]
  answers: AnswerRow[]
  questions: QuestionMeta[]
  partners: { id: string; name: string; code?: string }[]
}): Sheet | null {
  const metaById = new Map(input.questions.map((m) => [m.id, m]))
  const byResponse = new Map<string, Map<string, unknown>>()
  for (const a of input.answers) {
    let m = byResponse.get(a.response_id)
    if (!m) byResponse.set(a.response_id, (m = new Map()))
    m.set(a.question_id, a.value)
  }
  const concernees = input.responses.filter((r) => byResponse.get(r.id)?.has(q(1)))
  if (concernees.length === 0) return null

  const structure = new Map(input.partners.map((p) => [p.id, p.code ?? p.name]))
  const rows: Cell[][] = [...concernees]
    .sort((a, b) => a.submitted_on.localeCompare(b.submitted_on))
    .map((r) => {
      const ans = byResponse.get(r.id)!
      const texte = (n: number) => answerText(metaById.get(q(n)), ans.get(q(n)))
      return [
        parseDay(r.submitted_on),
        r.partner_id ? (structure.get(r.partner_id) ?? '') : 'Sans partenaire',
        housingLabel(r.housing),
        texte(1),
        tauxPose(ans.get(q(1))),
        ...COLONNES.slice(1).map((c) => texte(c.question)),
      ]
    })
  return {
    name: 'Bilan 16 colonnes',
    rows: [ENTETE_CDC, ...rows],
    header: true,
    widths: [12, 18, 14, 40, 10, 36, 20, 50, 20, 20, 16, 30, 24, 30, 14, 50],
  }
}

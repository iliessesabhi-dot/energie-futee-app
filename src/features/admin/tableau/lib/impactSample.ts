// Exemple du cahier des charges V3 (N = 50), pour les tests et l'aperçu.
import type { PartnerStats } from '../../../../types/domain'
import { IMPACT_QUESTIONS as Q } from './impact'
import type { QuestionMeta } from './stats'

const opts = (pairs: [string, string][]) => pairs.map(([value, fr]) => ({ value, label: { fr } }))
const meta = (id: string, type: QuestionMeta['type'], options: QuestionMeta['options']): QuestionMeta => ({
  id,
  type,
  label: { fr: id },
  options,
  position: 1,
  active: true,
  questionnaire_id: 'qn',
})

export const SAMPLE_METAS: QuestionMeta[] = [
  meta(
    Q.pose,
    'multiple',
    opts([
      ['thermometre', 'Thermomètre'],
      ['sablier', 'Sablier de douche'],
      ['coupe-veille', 'Bloc de prises'],
      ['ampoule', 'Ampoule LED'],
      ['robinet', 'Kit robinet'],
      ['bas-de-porte', 'Bas de porte'],
      ['joint', 'Joint portes et fenêtres'],
      ['aucun', 'Aucun pour l’instant'],
    ]),
  ),
  meta(
    Q.freins,
    'multiple',
    opts([
      ['tout_pose', 'Tout est posé'],
      ['pas_adapte', 'Pas adapté à mon logement'],
      ['trop_difficile', 'Trop difficile à poser'],
      ['peur_abimer', 'Peur d’abîmer le logement'],
      ['pas_le_temps', 'Pas eu le temps'],
      ['pas_utile', 'Pas utile'],
      ['autre', 'Autre raison'],
    ]),
  ),
  meta(
    Q.gestes,
    'multiple',
    opts([
      ['eteint_bloc', 'J’éteins le bloc de prises la nuit'],
      ['surveille_19', 'Je vérifie les 19 °C'],
      ['douche_5min', 'Douches de 5 minutes'],
      ['aere_radiateur_coupe', 'J’aère, radiateur coupé'],
      ['radiateurs_degages', 'Radiateurs dégagés'],
      ['autre', 'Autre geste'],
    ]),
  ),
  meta(
    Q.confort,
    'single',
    opts([
      ['souvent_froid', '🥶 J’ai souvent froid'],
      ['moyen', '😐 C’est moyen'],
      ['plus_chaud', '😊 J’ai plus chaud'],
    ]),
  ),
]

const q = (question_id: string, counts: Record<string, number>, answered = 50) => ({
  question_id,
  type: 'multiple' as const,
  label: { fr: question_id },
  active: true,
  answered,
  counts,
})

export const SAMPLE_STATS: PartnerStats = {
  total: 50,
  threshold: 5,
  below_threshold: false,
  questions: [
    q(Q.pose, {
      ampoule: 48,
      'coupe-veille': 45,
      joint: 37,
      thermometre: 36,
      'bas-de-porte': 34,
      sablier: 32,
      robinet: 27,
      aucun: 1,
    }),
    q(Q.freins, { tout_pose: 12, pas_adapte: 12, peur_abimer: 6, trop_difficile: 3, pas_le_temps: 2, autre: 1 }, 50),
    q(Q.gestes, {
      eteint_bloc: 44,
      surveille_19: 37,
      aere_radiateur_coupe: 41,
      radiateurs_degages: 34,
      douche_5min: 23,
      autre: 2,
    }),
    { ...q(Q.confort, { souvent_froid: 9, moyen: 16, plus_chaud: 25 }), type: 'single' },
  ],
}

// Données de test partagées (forme réelle de partner_stats, cf. supabase/seed.sql).
import type { PartnerStats } from '../../../../types/domain'
import type { QuestionMeta } from './stats'

export const Q_EQUIP = '00000000-0000-4000-c000-000000000001'
export const Q_FACES = '00000000-0000-4000-c000-000000000002'
export const Q_BILLS = '00000000-0000-4000-c000-000000000003'
export const Q_TEXT = '00000000-0000-4000-c000-000000000004'
export const QN = '00000000-0000-4000-b000-000000000001'
export const MULHOUSE = '00000000-0000-4000-a000-000000000001'

export const metas: QuestionMeta[] = [
  {
    id: Q_EQUIP,
    type: 'multiple',
    label: { fr: 'Équipements en service ?' },
    position: 1,
    active: true,
    questionnaire_id: QN,
    options: [
      { value: 'ampoule', label: { fr: 'Ampoule LED' } },
      { value: 'robinet', label: { fr: 'Kit robinet' } },
      { value: 'joint', label: { fr: 'Joint isolant' } },
    ],
  },
  {
    id: Q_FACES,
    type: 'faces3',
    label: { fr: 'Plus de confort ?' },
    position: 2,
    active: true,
    questionnaire_id: QN,
    options: [],
  },
  {
    id: Q_BILLS,
    type: 'single',
    label: { fr: 'Factures en baisse ?' },
    position: 3,
    active: false,
    questionnaire_id: QN,
    options: [
      { value: 'oui', label: { fr: 'Oui' } },
      { value: 'non', label: { fr: 'Non' } },
    ],
  },
  {
    id: Q_TEXT,
    type: 'text',
    label: { fr: 'Une remarque ?' },
    position: 4,
    active: true,
    questionnaire_id: QN,
    options: [],
  },
]

export const stats: PartnerStats = {
  total: 8,
  below_threshold: false,
  threshold: 5,
  by_housing: { t1: 3, t2_t3: 3, t4_plus: 2 },
  by_lang: { fr: 4, ar: 2, tr: 1, ro: 1 },
  questions: [
    {
      question_id: Q_EQUIP,
      type: 'multiple',
      label: { fr: 'Équipements en service ?' },
      active: true,
      answered: 8,
      counts: { ampoule: 8, robinet: 4, ancien: 1 },
    },
    {
      question_id: Q_FACES,
      type: 'faces3',
      label: { fr: 'Plus de confort ?' },
      active: true,
      answered: 8,
      counts: { good: 5, bad: 1, neutral: 2 },
    },
    {
      question_id: Q_BILLS,
      type: 'single',
      label: { fr: 'Factures en baisse ?' },
      active: false,
      answered: 7,
      counts: { oui: 4, non: 3 },
    },
    { question_id: Q_TEXT, type: 'text', label: { fr: 'Une remarque ?' }, active: true, answered: 2, counts: {} },
  ],
}

import { describe, expect, it } from 'vitest'
import { answerText, buildExportSheets } from './exportSheets'
import { metas, MULHOUSE, Q_BILLS, Q_EQUIP, Q_FACES, Q_TEXT, QN, stats } from './fixtures'

const responses = [
  { id: 'r2', questionnaire_id: QN, partner_id: MULHOUSE, lang: 'ar', housing: 't1', submitted_on: '2026-11-20' },
  { id: 'r1', questionnaire_id: QN, partner_id: null, lang: 'fr', housing: null, submitted_on: '2026-11-02' },
]
const answers = [
  { response_id: 'r1', question_id: Q_EQUIP, value: ['ampoule', 'joint'] },
  { response_id: 'r1', question_id: Q_FACES, value: 'good' },
  { response_id: 'r1', question_id: Q_TEXT, value: '=SOMME(A1) le joint se décolle' },
  { response_id: 'r2', question_id: Q_BILLS, value: 'non' },
]

describe('export Excel', () => {
  it('écrit les réponses en toutes lettres', () => {
    expect(answerText(metas[0], ['ampoule', 'robinet'])).toBe('Ampoule LED ; Kit robinet')
    expect(answerText(metas[1], 'neutral')).toBe('Moyen')
    expect(answerText(metas[2], 'oui')).toBe('Oui')
    expect(answerText(metas[3], 'texte')).toBe('texte')
    expect(answerText(undefined, 'brut')).toBe('brut')
    expect(answerText(metas[0], undefined)).toBe('')
  })

  it('construit la synthèse, une ligne par réponse et le dépannage', () => {
    const [syn, rep, faq] = buildExportSheets({
      scope: 'Tous les partenaires, depuis le début',
      generatedOn: new Date(2026, 11, 4, 12),
      stats,
      questions: metas,
      responses,
      answers,
      partners: [{ id: MULHOUSE, name: 'CCAS de Mulhouse' }],
      questionnaires: [{ id: QN, title: 'Bilan à 3 mois' }],
      faq: [
        { id: 'robinet.fuite', label: 'Le robinet fuit', count: 3, unresolved: false },
        { id: 'robinet.non-regle', label: 'Robinet', count: 1, unresolved: true },
      ],
    })

    expect(syn.name).toBe('Synthèse')
    expect(syn.rows).toContainEqual(['Nombre de réponses', 8])
    expect(syn.rows).toContainEqual(['Factures en baisse ? (désactivée)', 'Réponses', '%'])
    expect(syn.rows).toContainEqual(['Ampoule LED', 8, 100])

    expect(rep.header).toBe(true)
    expect(rep.rows[0]).toEqual([
      'Date',
      'Partenaire',
      'Langue',
      'Logement',
      'Équipements en service ?',
      'Plus de confort ?',
      'Factures en baisse ?',
      'Une remarque ?',
    ])
    // tri par date, aucune colonne d'identifiant ni d'heure
    expect(rep.rows[1]).toEqual([
      new Date(2026, 10, 2),
      'Sans partenaire',
      'Français (FR)',
      'Non précisé',
      'Ampoule LED ; Joint isolant',
      'Positif',
      '',
      '=SOMME(A1) le joint se décolle',
    ])
    expect(rep.rows[2].slice(1, 4)).toEqual(['CCAS de Mulhouse', 'العربية (AR)', 'Studio / T1'])
    expect(rep.rows[2][6]).toBe('Non')

    expect(faq.rows).toEqual([
      ['Dépannage', 'Type', 'Identifiant', 'Nombre'],
      ['Le robinet fuit', 'Question consultée', 'robinet.fuite', 3],
      ['Robinet', 'Problème non réglé', 'robinet.non-regle', 1],
    ])
  })

  it('ajoute la colonne Questionnaire s’il y en a plusieurs', () => {
    const [, rep] = buildExportSheets({
      scope: '',
      generatedOn: new Date(),
      stats,
      questions: metas,
      responses: [...responses, { ...responses[0], id: 'r3', questionnaire_id: 'autre' }],
      answers,
      partners: [],
      questionnaires: [{ id: QN, title: 'Bilan à 3 mois' }],
      faq: [],
    })
    expect(rep.rows[0].slice(0, 3)).toEqual(['Date', 'Partenaire', 'Questionnaire'])
  })
})

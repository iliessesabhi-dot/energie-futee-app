import { describe, expect, it } from 'vitest'
import { buildExportSheets } from './exportSheets'
import { ENTETE_CDC, tauxPose } from './colonnesCdc'

const q = (n: number) => `00000000-0000-4000-c000-${String(n).padStart(12, '0')}`
const opt = (value: string, fr: string) => ({ value, label: { fr } })
const meta = (n: number, type: 'single' | 'multiple' | 'text', options: ReturnType<typeof opt>[] = []) => ({
  id: q(n),
  type,
  label: { fr: `Q${n}` },
  options,
  position: n,
  active: true,
  questionnaire_id: 'qn',
})

describe('feuille « Bilan 16 colonnes »', () => {
  it('compte les équipements posés sur 7', () => {
    expect(tauxPose(['ampoule', 'joint', 'thermometre'])).toBe('3/7')
    expect(tauxPose(['aucun'])).toBe('0/7')
    expect(tauxPose(undefined)).toBe('')
  })

  it('a les 16 colonnes du cahier des charges, dans l’ordre', () => {
    expect(ENTETE_CDC).toHaveLength(16)
  })

  it('range chaque réponse du questionnaire V3 dans sa colonne', () => {
    const sheets = buildExportSheets({
      scope: '',
      generatedOn: new Date(),
      stats: { total: 1 } as never,
      questions: [
        meta(1, 'multiple', [opt('ampoule', 'Ampoule LED'), opt('joint', 'Joint')]),
        meta(7, 'single', [opt('oui', 'Oui'), opt('non', 'Non')]),
        meta(4, 'text'),
      ],
      responses: [
        {
          id: 'r1',
          questionnaire_id: 'qn',
          partner_id: 'p1',
          lang: 'fr',
          housing: 't2_t3',
          heating: null,
          submitted_on: '2026-12-10',
        },
      ],
      answers: [
        { response_id: 'r1', question_id: q(1), value: ['ampoule', 'joint'] },
        { response_id: 'r1', question_id: q(7), value: 'oui' },
        { response_id: 'r1', question_id: q(4), value: '=1+1 merci' },
      ],
      partners: [{ id: 'p1', name: 'CCAS de Mulhouse', code: 'CCAS_MLH_01' }],
      questionnaires: [],
      faq: [],
    })
    const s = sheets.find((x) => x.name === 'Bilan 16 colonnes')!
    expect(s.rows[0]).toEqual(ENTETE_CDC)
    const l = s.rows[1]
    expect(l).toHaveLength(16)
    expect(l[1]).toBe('CCAS_MLH_01')
    expect(l[2]).toBe('T2 – T3')
    expect(l[3]).toBe('Ampoule LED ; Joint')
    expect(l[4]).toBe('2/7')
    expect(l[14]).toBe('Oui')
    expect(l[15]).toBe('=1+1 merci')
  })

  it('n’ajoute pas la feuille sans question V3', () => {
    const sheets = buildExportSheets({
      scope: '',
      generatedOn: new Date(),
      stats: { total: 0 } as never,
      questions: [],
      responses: [],
      answers: [],
      partners: [],
      questionnaires: [],
      faq: [],
    })
    expect(sheets.map((s) => s.name)).not.toContain('Bilan 16 colonnes')
  })
})

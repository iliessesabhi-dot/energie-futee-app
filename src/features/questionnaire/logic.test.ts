import { beforeEach, describe, expect, it } from 'vitest'
import { storage } from '../../lib/storage'
import type { Question } from '../../types/domain'
import {
  buildAnswers,
  canGoNext,
  hasSent,
  hasValue,
  markSent,
  parseQuestionnaire,
  readHousing,
  toggleOption,
  toScreens,
  toSubmitError,
  wantsDetail,
} from './logic'

const q = (over: Partial<Question>): Question => ({
  id: 'q1',
  position: 1,
  type: 'single',
  label: { fr: 'Question' },
  options: [],
  required: true,
  max_length: 280,
  ...over,
})

const multiple = q({
  id: 'm',
  type: 'multiple',
  options: [
    { value: 'a', label: { fr: 'A' } },
    { value: 'b', label: { fr: 'B' } },
    { value: 'c', label: { fr: 'C' } },
  ],
})
const text = q({ id: 't', type: 'text', required: false, max_length: 10 })

beforeEach(() => localStorage.clear())

describe('hasValue et canGoNext', () => {
  it('choix multiple : au moins une case', () => {
    expect(hasValue(multiple, [])).toBe(false)
    expect(hasValue(multiple, ['a'])).toBe(true)
  })
  it('texte : les espaces seuls ne comptent pas', () => {
    expect(hasValue(text, '   ')).toBe(false)
    expect(hasValue(text, ' ok ')).toBe(true)
  })
  it('question obligatoire bloquée sans réponse, facultative libre', () => {
    expect(canGoNext(q({}), undefined)).toBe(false)
    expect(canGoNext(q({}), 'oui')).toBe(true)
    expect(canGoNext(text, undefined)).toBe(true)
  })
})

describe('buildAnswers', () => {
  it("n'envoie que les questions répondues, texte nettoyé et coupé", () => {
    const faces = q({ id: 'f', type: 'faces3' })
    const answers = buildAnswers([multiple, faces, text], { m: ['b', 'zz', 'a'], f: 'good', t: '  0123456789abc ' })
    expect(answers).toEqual([
      { question_id: 'm', value: ['b', 'a'] },
      { question_id: 'f', value: 'good' },
      { question_id: 't', value: '0123456789' },
    ])
  })
  it('ignore une question facultative laissée vide', () => {
    expect(buildAnswers([text], { t: '  ' })).toEqual([])
  })
})

describe('toggleOption', () => {
  it("coche et décoche en gardant l'ordre des options", () => {
    let v = toggleOption(multiple, undefined, 'c')
    v = toggleOption(multiple, v, 'a')
    expect(v).toEqual(['a', 'c'])
    expect(toggleOption(multiple, v, 'a')).toEqual(['c'])
  })
})

describe('une réponse par téléphone', () => {
  it('retient les questionnaires envoyés', () => {
    expect(hasSent('x')).toBe(false)
    markSent('x')
    markSent('x')
    expect(hasSent('x')).toBe(true)
    expect(storage.getJson('surveysSent', [])).toEqual(['x'])
  })
  it('résiste à une valeur abîmée', () => {
    storage.set('surveysSent', '{pas du json')
    expect(hasSent('x')).toBe(false)
    storage.set('surveysSent', '"texte"')
    markSent('y')
    expect(hasSent('y')).toBe(true)
  })
  it('ne garde que les 20 derniers', () => {
    for (let i = 0; i < 25; i++) markSent(`id${i}`)
    expect(hasSent('id0')).toBe(false)
    expect(hasSent('id24')).toBe(true)
  })
})

describe('readHousing', () => {
  it('accepte seulement une taille connue', () => {
    expect(readHousing()).toBe(null)
    storage.set('housing', 't2_t3')
    expect(readHousing()).toBe('t2_t3')
    storage.set('housing', 'chateau')
    expect(readHousing()).toBe(null)
  })
})

describe('parseQuestionnaire', () => {
  it('null si rien de publié ou aucune question', () => {
    expect(parseQuestionnaire(null)).toBe(null)
    expect(parseQuestionnaire({ id: 'a', title: 't', partner_id: null, questions: [] })).toBe(null)
  })
  it('trie les questions par position', () => {
    const r = parseQuestionnaire({
      id: 'a',
      title: 't',
      partner_id: null,
      questions: [q({ id: '2', position: 2 }), q({ id: '1', position: 1, options: undefined })],
    })
    expect(r?.questions.map((x) => x.id)).toEqual(['1', '2'])
    expect(r?.questions[0].options).toEqual([])
  })
})

describe('toSubmitError', () => {
  it('reconnaît les codes de la base', () => {
    expect(toSubmitError({ message: 'questionnaire_closed' })).toBe('questionnaire_closed')
    expect(toSubmitError({ message: 'invalid_option' })).toBe('invalid_option')
  })
  it('sinon : problème réseau', () => {
    expect(toSubmitError(new TypeError('Failed to fetch'))).toBe('network')
    expect(toSubmitError(undefined)).toBe('network')
  })
})

describe('champ « Précisez » (Autre : réponse libre)', () => {
  const avecAutre = q({
    id: 'g',
    type: 'multiple',
    options: [
      { value: 'a', label: { fr: 'A' } },
      { value: 'autre', label: { fr: 'Autre' } },
    ],
  })
  const precisez = q({ id: 'p', position: 2, type: 'text', required: false })
  const remarque = q({ id: 'r', position: 3, type: 'text', required: false })

  it('rattache le texte facultatif qui suit une question avec « autre », pas le suivant', () => {
    const screens = toScreens([avecAutre, precisez, remarque])
    expect(screens.map((s) => [s.question.id, s.detail?.id])).toEqual([
      ['g', 'p'],
      ['r', undefined],
    ])
  })

  it('ne rattache rien sans option « autre » ni à une question texte obligatoire', () => {
    expect(toScreens([multiple, precisez])).toHaveLength(2)
    expect(toScreens([avecAutre, q({ id: 'o', type: 'text', required: true })])).toHaveLength(2)
  })

  it('n’envoie le « Précisez » que si « autre » est coché', () => {
    expect(wantsDetail(['a', 'autre'])).toBe(true)
    expect(wantsDetail('autre')).toBe(true)
    expect(wantsDetail(['a'])).toBe(false)
    const qs = [avecAutre, precisez, remarque]
    expect(buildAnswers(qs, { g: ['a'], p: 'garage', r: 'merci' }).map((a) => a.question_id)).toEqual(['g', 'r'])
    expect(buildAnswers(qs, { g: ['autre'], p: 'garage' }).map((a) => a.question_id)).toEqual(['g', 'p'])
  })
})

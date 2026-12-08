import { describe, expect, it } from 'vitest'
import {
  canRemoveAccess,
  checkDraft,
  checkInvite,
  checkPartner,
  checkPartnerContact,
  cleanI18n,
  creatableRoles,
  errorMessage,
  move,
  positionChanges,
  publishProblems,
  toPartnerContact,
  slugify,
  uniqueValue,
  type QuestionDraft,
} from './rules'

const draft = (over: Partial<QuestionDraft> = {}): QuestionDraft => ({
  type: 'single',
  label: { fr: 'Vous avez posé les ampoules ?' },
  help: {},
  options: [
    { value: 'oui', label: { fr: 'Oui' } },
    { value: 'non', label: { fr: 'Non', en: 'No' } },
  ],
  required: true,
  max_length: 280,
  ...over,
})

describe('cleanI18n', () => {
  it('garde les langues remplies et exige le français', () => {
    expect(cleanI18n({ fr: ' Bonjour ', en: '  ', ar: 'مرحبا' })).toEqual({ fr: 'Bonjour', ar: 'مرحبا' })
    expect(cleanI18n({ en: 'Hello' })).toBeNull()
    expect(cleanI18n(null)).toBeNull()
  })
})

describe('valeurs des options', () => {
  it('slugify enlève accents et ponctuation', () => {
    expect(slugify('Très bien !')).toBe('tres-bien')
    expect(slugify('   ')).toBe('')
  })
  it('uniqueValue évite les doublons', () => {
    expect(uniqueValue('Oui', ['oui', 'oui-2'])).toBe('oui-3')
    expect(uniqueValue('', [])).toBe('option')
  })
})

describe('checkDraft', () => {
  it('accepte une question valide et nettoie les textes', () => {
    const r = checkDraft(draft({ help: { fr: '  ' } }))
    expect(r.errors).toEqual([])
    expect(r.value?.help).toBeNull()
    expect(r.value?.options[1].label).toEqual({ fr: 'Non', en: 'No' })
  })
  it('exige le français', () => {
    expect(checkDraft(draft({ label: { en: 'Hello' } })).errors[0]).toMatch(/français/)
    expect(checkDraft(draft({ help: { en: 'Help' } })).errors).toHaveLength(1)
  })
  it('exige 2 réponses pour un choix', () => {
    expect(checkDraft(draft({ options: [{ value: 'a', label: { fr: 'A' } }] })).errors).toContain(
      'Il faut au moins 2 réponses possibles.',
    )
  })
  it("ignore les options d'une question visages ou texte", () => {
    const r = checkDraft(draft({ type: 'faces3' }))
    expect(r.value?.options).toEqual([])
    expect(r.value?.max_length).toBe(280)
  })
  it('limite les textes libres à 280 caractères', () => {
    expect(checkDraft(draft({ type: 'text', max_length: 300 })).errors).toHaveLength(1)
    expect(checkDraft(draft({ label: { fr: 'x'.repeat(281) } })).errors).toHaveLength(1)
    expect(checkDraft(draft({ type: 'text', max_length: 120 })).value?.max_length).toBe(120)
  })
  it('une question avec réponses garde son type et ses options', () => {
    const locked = { type: 'single' as const, optionValues: ['oui', 'non'] }
    expect(checkDraft(draft(), locked).errors).toEqual([])
    expect(checkDraft(draft({ type: 'multiple' }), locked).errors[0]).toMatch(/type ne change pas/)
    const sansNon = draft({
      options: [
        { value: 'oui', label: { fr: 'Oui' } },
        { value: 'peut-etre', label: { fr: 'Peut-être' } },
      ],
    })
    expect(checkDraft(sansNon, locked).errors[0]).toMatch(/on ne retire pas/)
    // ajouter une option reste possible
    const plus = draft({ options: [...draft().options, { value: 'bientot', label: { fr: 'Bientôt' } }] })
    expect(checkDraft(plus, locked).errors).toEqual([])
  })
})

describe('ordre des questions', () => {
  it('move déplace sans muter', () => {
    const list = ['a', 'b', 'c']
    expect(move(list, 0, 2)).toEqual(['b', 'c', 'a'])
    expect(move(list, 0, 5)).toEqual(list)
    expect(list).toEqual(['a', 'b', 'c'])
  })
  it('positionChanges ne renvoie que ce qui bouge', () => {
    expect(
      positionChanges([
        { id: 'b', position: 2 },
        { id: 'a', position: 1 },
        { id: 'c', position: 3 },
      ]),
    ).toEqual([
      { id: 'b', position: 1 },
      { id: 'a', position: 2 },
    ])
  })
  it('publication : au moins une question active', () => {
    expect(publishProblems([{ active: false }])).toHaveLength(1)
    expect(publishProblems([{ active: false }, { active: true }])).toEqual([])
  })
})

describe('partenaires', () => {
  it('vérifie nom et code', () => {
    expect(checkPartner('CCAS Mulhouse', 'mulhouse')).toEqual([])
    expect(checkPartner('', 'Mulhouse')).toHaveLength(2)
    expect(checkPartner('X', 'a')).toHaveLength(1)
  })
})

describe('comptes', () => {
  const admin = { user_id: 'a', role: 'association' as const, is_superadmin: false }
  const superadmin = { user_id: 's', role: 'association' as const, is_superadmin: true }
  const partner = { user_id: 'p', role: 'partner' as const, is_superadmin: false }

  it('un admin crée des partenaires, le super-admin aussi des admins', () => {
    expect(creatableRoles(admin)).toEqual(['partner'])
    expect(creatableRoles(superadmin)).toEqual(['association', 'partner'])
    expect(creatableRoles(partner)).toEqual([])
    expect(creatableRoles(null)).toEqual([])
  })

  it('checkInvite', () => {
    const form = { email: ' CCAS@Mulhouse.fr ', display_name: '', role: 'partner' as const, partner_id: 'x' }
    expect(checkInvite(form, admin).value).toEqual({
      email: 'ccas@mulhouse.fr',
      display_name: null,
      role: 'partner',
      partner_id: 'x',
    })
    expect(checkInvite({ ...form, partner_id: '' }, admin).errors).toHaveLength(1)
    expect(checkInvite({ ...form, email: 'pas-un-mail' }, admin).errors).toHaveLength(1)
    const adminForm = { ...form, role: 'association' as const }
    expect(checkInvite(adminForm, admin).errors[0]).toMatch(/super-admin/)
    expect(checkInvite(adminForm, superadmin).value?.partner_id).toBeNull()
  })

  it('retrait des accès', () => {
    expect(canRemoveAccess(admin, partner)).toBe(true)
    expect(canRemoveAccess(admin, { ...admin, user_id: 'b' })).toBe(false)
    expect(canRemoveAccess(superadmin, admin)).toBe(true)
    expect(canRemoveAccess(superadmin, superadmin)).toBe(false)
    expect(canRemoveAccess(partner, partner)).toBe(false)
  })
})

describe('errorMessage', () => {
  it('traduit les erreurs courantes', () => {
    expect(errorMessage({ code: '23505' })).toMatch(/existe déjà/)
    expect(errorMessage({ message: 'question_has_answers: type cannot change' })).toMatch(/nouvelle question/)
    expect(errorMessage({ message: 'new row violates row-level security policy' })).toMatch(/droit/)
    expect(errorMessage(null)).toBe('Erreur inconnue.')
  })
})

describe('contact du partenaire', () => {
  const ok = { phone: '03 89 33 78 00', hours: { fr: 'Lundi au vendredi, 9 h à 12 h' }, place: 'Accueil du CCAS' }

  it('accepte un contact complet, ou vide', () => {
    expect(checkPartnerContact(ok)).toEqual([])
    expect(checkPartnerContact({ phone: '', hours: {}, place: '' })).toEqual([])
    expect(checkPartnerContact({ ...ok, phone: '+33 3 89 33 78 00' })).toEqual([])
    expect(checkPartnerContact({ ...ok, phone: '03.89.33.78.00' })).toEqual([])
    expect(checkPartnerContact({ ...ok, phone: '03-89-33-78-00' })).toEqual([])
  })

  it('refuse un téléphone invalide', () => {
    const msg = 'Numéro de téléphone invalide : chiffres, espaces, points ou tirets.'
    for (const phone of ['abc', '03 89 (33)', '12345', '+', '0'.repeat(25)])
      expect(checkPartnerContact({ ...ok, phone })).toEqual([msg])
  })

  it('limite le lieu à 200 et les horaires à 280 caractères', () => {
    expect(checkPartnerContact({ ...ok, place: 'x'.repeat(200) })).toEqual([])
    expect(checkPartnerContact({ ...ok, place: 'x'.repeat(201) })).toHaveLength(1)
    expect(checkPartnerContact({ ...ok, hours: { fr: 'x'.repeat(280) } })).toEqual([])
    expect(checkPartnerContact({ ...ok, hours: { fr: 'x'.repeat(281) } })).toHaveLength(1)
  })

  it('exige le français dès qu’une traduction des horaires est remplie', () => {
    expect(checkPartnerContact({ ...ok, hours: { fr: '', tr: 'Pazartesi' } })).toHaveLength(1)
    expect(checkPartnerContact({ ...ok, hours: { fr: ' ', tr: '  ' } })).toEqual([])
  })

  it('nettoie : champs vides en null, traductions vides retirées', () => {
    expect(
      toPartnerContact({ phone: ' 03 89 33 78 00 ', hours: { fr: ' Lundi ', tr: ' ', ar: '' }, place: ' Accueil ' }),
    ).toEqual({
      contact_phone: '03 89 33 78 00',
      contact_hours: { fr: 'Lundi' },
      contact_place: 'Accueil',
    })
    expect(toPartnerContact({ phone: ' ', hours: { fr: '' }, place: '' })).toEqual({
      contact_phone: null,
      contact_hours: null,
      contact_place: null,
    })
  })
})

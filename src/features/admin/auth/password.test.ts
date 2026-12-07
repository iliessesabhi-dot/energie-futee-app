import { describe, expect, it } from 'vitest'
import { checkPassword, generatePassword, mustChangePassword } from './password'

describe('mots de passe du back-office', () => {
  it('génère un mot de passe lisible et valide, différent à chaque fois', () => {
    const a = generatePassword()
    expect(a).toMatch(/^[A-HJ-NP-Za-km-z2-9]{12}$/)
    expect(checkPassword(a)).toEqual([])
    expect(generatePassword()).not.toBe(a)
  })

  it('refuse un mot de passe trop court ou mal confirmé', () => {
    expect(checkPassword('court')).toHaveLength(1)
    expect(checkPassword('assez-long-123', 'autre-chose-123')).toEqual([
      'Les deux mots de passe ne sont pas identiques.',
    ])
    expect(checkPassword('assez-long-123', 'assez-long-123')).toEqual([])
  })

  it('reconnaît un compte au mot de passe provisoire', () => {
    expect(mustChangePassword({ app_metadata: { must_change_password: true } })).toBe(true)
    expect(mustChangePassword({ app_metadata: {} })).toBe(false)
    expect(mustChangePassword(null)).toBe(false)
  })
})

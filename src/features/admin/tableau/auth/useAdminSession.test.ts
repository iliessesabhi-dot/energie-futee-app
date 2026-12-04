import { describe, expect, it } from 'vitest'
import { linkError } from './useAdminSession'

describe('lien de connexion', () => {
  it('ne signale rien sans erreur', () => {
    expect(linkError('')).toBeUndefined()
    expect(linkError('#access_token=abc&type=magiclink')).toBeUndefined()
  })

  it('explique un lien expiré', () => {
    expect(linkError('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid')).toBe(
      'Ce lien a expiré ou a déjà servi. Demandez un nouveau lien.',
    )
  })

  it('reprend le message de Supabase sinon', () => {
    expect(linkError('#error=server_error&error_description=Boom+here')).toBe('Boom here')
  })
})

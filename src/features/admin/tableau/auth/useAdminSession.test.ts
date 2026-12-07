import { beforeEach, describe, expect, it, vi } from 'vitest'

const signIn = vi.fn()
vi.mock('../../../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword: signIn } } }))

const { signInWithPassword } = await import('./useAdminSession')

describe('connexion par mot de passe', () => {
  beforeEach(() => signIn.mockReset())

  it('refuse une adresse invalide sans appeler Supabase', async () => {
    expect(await signInWithPassword('pas-une-adresse', 'x')).toBe('Adresse e-mail invalide.')
    expect(signIn).not.toHaveBeenCalled()
  })

  it('normalise l’adresse et réussit', async () => {
    signIn.mockResolvedValue({ error: null })
    expect(await signInWithPassword('  Asso@Exemple.org ', 'secret-12345')).toBeNull()
    expect(signIn).toHaveBeenCalledWith({ email: 'asso@exemple.org', password: 'secret-12345' })
  })

  it('explique un mauvais mot de passe', async () => {
    signIn.mockResolvedValue({ error: { message: 'Invalid login credentials', status: 400 } })
    expect(await signInWithPassword('asso@exemple.org', 'faux')).toBe('Adresse e-mail ou mot de passe incorrect.')
  })
})

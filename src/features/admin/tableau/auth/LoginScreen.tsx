import { useState, type FormEvent } from 'react'
import { Button, Notice } from '../../../../ui'
import { signInWithPassword } from './useAdminSession'

/** Connexion par adresse e-mail et mot de passe. Les comptes sont créés par l'association. */
export function LoginScreen({ error }: { error?: string }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | undefined>(error)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setProblem(undefined)
    const err = await signInWithPassword(email, password)
    setBusy(false)
    if (err) setProblem(err)
  }

  const field = 'min-h-touch w-full rounded-md border-2 border-ligne bg-blanc px-3 focus:border-bleu'
  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-md space-y-4 rounded-lg border border-ligne bg-blanc p-6 shadow-card"
    >
      <h1 className="text-xl font-bold text-bleu">Connexion</h1>
      <p>Connectez-vous avec l’adresse e-mail et le mot de passe que l’association vous a transmis.</p>
      {problem && <Notice level="alert">{problem}</Notice>}
      <label className="block">
        <span className="mb-1 block font-semibold text-bleu">Adresse e-mail</span>
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
      </label>
      <label className="block">
        <span className="mb-1 block font-semibold text-bleu">Mot de passe</span>
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={field}
        />
      </label>
      <Button type="submit" block disabled={busy}>
        {busy ? 'Connexion…' : 'Se connecter'}
      </Button>
      <p className="text-sm text-gris">
        Mot de passe oublié ? Demandez à l’association de vous en donner un nouveau. Accès réservé à l’association et à
        ses partenaires.
      </p>
    </form>
  )
}

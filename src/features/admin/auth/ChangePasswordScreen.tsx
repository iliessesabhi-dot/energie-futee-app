import { useState, type FormEvent } from 'react'
import { Button, Notice } from '../../../ui'
import { supabase } from '../../../lib/supabase'
import { checkPassword, MIN_PASSWORD } from './password'

/**
 * Première connexion avec un mot de passe provisoire : on ne passe pas sans en choisir un nouveau.
 * Le serveur retire le drapeau au changement ; on renouvelle ensuite le jeton pour que la base
 * rouvre l'accès (la session suivante n'a plus must_change_password).
 */
export function ChangePasswordScreen({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = checkPassword(password, confirm)
    setErrors(found)
    if (found.length) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setBusy(false)
      setErrors([
        /different from the old|same password/i.test(error.message)
          ? 'Choisissez un mot de passe différent du mot de passe provisoire.'
          : `Changement impossible : ${error.message}`,
      ])
      return
    }
    const refreshed = await supabase.auth.refreshSession()
    setBusy(false)
    if (refreshed.error) setErrors(['Mot de passe changé. Reconnectez-vous avec le nouveau.'])
  }

  return (
    <form
      onSubmit={submit}
      className="mx-auto max-w-md space-y-4 rounded-lg border border-ligne bg-blanc p-6 shadow-card"
    >
      <h1 className="text-xl font-bold text-bleu">Choisissez votre mot de passe</h1>
      <p>
        Vous êtes connecté avec <strong className="break-all">{email}</strong> et un mot de passe provisoire. Choisissez
        le vôtre pour accéder au back-office.
      </p>
      {errors.length > 0 && (
        <Notice level="alert">
          {errors.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Notice>
      )}
      <label className="block">
        <span className="mb-1 block font-semibold text-bleu">Nouveau mot de passe</span>
        <input
          type="password"
          required
          autoComplete="new-password"
          minLength={MIN_PASSWORD}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="min-h-touch w-full rounded-md border-2 border-ligne bg-blanc px-3 focus:border-bleu"
        />
        <span className="mt-1 block text-sm text-gris">{MIN_PASSWORD} caractères au minimum.</span>
      </label>
      <label className="block">
        <span className="mb-1 block font-semibold text-bleu">Même mot de passe, une 2e fois</span>
        <input
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="min-h-touch w-full rounded-md border-2 border-ligne bg-blanc px-3 focus:border-bleu"
        />
      </label>
      <Button type="submit" block disabled={busy}>
        {busy ? 'Enregistrement…' : 'Enregistrer et continuer'}
      </Button>
      <Button type="button" variant="ghost" block onClick={onSignOut}>
        Se déconnecter
      </Button>
    </form>
  )
}

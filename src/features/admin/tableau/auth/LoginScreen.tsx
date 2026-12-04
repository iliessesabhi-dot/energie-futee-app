import { useState, type FormEvent } from 'react'
import { Button, Notice } from '../../../../ui'
import { ROUTES } from '../../../../routes'
import { sendMagicLink } from './useAdminSession'

/** Connexion sans mot de passe : la personne reçoit un lien par e-mail. */
export function LoginScreen({ error }: { error?: string }) {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | undefined>(error)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setProblem(undefined)
    const err = await sendMagicLink(email, `${window.location.origin}${ROUTES.admin}`)
    setSending(false)
    if (err) setProblem(err)
    else setSentTo(email.trim().toLowerCase())
  }

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-lg border border-ligne bg-blanc p-6 shadow-card">
      <h1 className="text-xl font-bold text-bleu">Connexion</h1>
      {sentTo ? (
        <>
          <Notice level="ok" title="Lien envoyé">
            Ouvrez l’e-mail reçu à <strong>{sentTo}</strong> et cliquez sur le lien. Pensez aux courriers indésirables.
          </Notice>
          <Button variant="ghost" onClick={() => setSentTo(null)}>
            Changer d’adresse ou renvoyer
          </Button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <p>Entrez votre adresse e-mail. Vous recevrez un lien pour vous connecter, sans mot de passe.</p>
          {problem && <Notice level="alert">{problem}</Notice>}
          <label className="block">
            <span className="mb-1 block font-semibold text-bleu">Adresse e-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-touch w-full rounded-md border-2 border-ligne bg-blanc px-3 focus:border-bleu"
            />
          </label>
          <Button type="submit" block disabled={sending}>
            {sending ? 'Envoi…' : 'Recevoir le lien'}
          </Button>
          <p className="text-sm text-gris">Accès réservé à l’association et à ses partenaires.</p>
        </form>
      )}
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button, Card } from '../../../../ui'
import { ROUTES } from '../../../../routes'
import { AdminShell } from '../components/AdminShell'
import { Messages, SelectField, StatusBadge, TextField } from '../components/Field'
import { createQuestionnaire, listPartners, listQuestionnaires } from '../lib/api'
import { useLoad } from '../lib/useLoad'

export function QuestionnairesList() {
  const navigate = useNavigate()
  const { data, error } = useLoad(() => Promise.all([listQuestionnaires(), listPartners()]))
  const [title, setTitle] = useState('')
  const [partner, setPartner] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [items, partners] = data ?? [[], []]
  const partnerName = (id: string | null) =>
    id ? (partners.find((p) => p.id === id)?.name ?? 'Partenaire') : 'Tous les partenaires'

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return setErrors(['Donnez un titre au questionnaire.'])
    try {
      const id = await createQuestionnaire(title.trim(), partner || null)
      navigate(`${ROUTES.adminEditeur}/${id}`)
    } catch (err) {
      setErrors([(err as Error).message])
    }
  }

  return (
    <AdminShell title="Questionnaires">
      {error && <Messages errors={[error]} />}
      {!data && !error && <p>Chargement…</p>}
      <ul className="space-y-3">
        {items.map((q) => (
          <li key={q.id}>
            <Link to={`${ROUTES.adminEditeur}/${q.id}`} className="block rounded-lg focus-visible:outline-3">
              <Card className="flex flex-wrap items-center gap-3 hover:border-bleu">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-bleu">{q.title}</p>
                  <p className="text-sm text-gris">{partnerName(q.partner_id)}</p>
                </div>
                <StatusBadge status={q.status} />
              </Card>
            </Link>
          </li>
        ))}
        {data && items.length === 0 && <p>Aucun questionnaire pour l’instant.</p>}
      </ul>

      <form onSubmit={create} className="space-y-3 rounded-lg bg-creme p-4">
        <h2 className="text-lg font-bold text-bleu">Nouveau questionnaire</h2>
        <TextField label="Titre" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <SelectField label="Pour qui ?" value={partner} onChange={(e) => setPartner(e.target.value)}>
          <option value="">Tous les partenaires</option>
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectField>
        <Messages errors={errors} />
        <Button type="submit">Créer en brouillon</Button>
      </form>
    </AdminShell>
  )
}

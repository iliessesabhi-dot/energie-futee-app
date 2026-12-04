import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button, Card } from '../../../../ui'
import { ROUTES } from '../../../../routes'
import { AdminShell } from '../components/AdminShell'
import { Messages, SelectField, StatusBadge, TextField } from '../components/Field'
import { QuestionForm, type FormMode } from '../components/QuestionForm'
import {
  createQuestion,
  deleteQuestion,
  getQuestionnaire,
  listPartners,
  listQuestions,
  publishQuestionnaire,
  replaceQuestion,
  savePositions,
  setQuestionActive,
  updateQuestion,
  updateQuestionnaire,
  type EditorQuestion,
  type QuestionnaireRow,
} from '../lib/api'
import { move, positionChanges, publishProblems, QUESTION_TYPE_LABELS } from '../lib/rules'
import { useLoad } from '../lib/useLoad'

type Editing = { mode: FormMode; question?: EditorQuestion } | null

export function QuestionnaireEdit() {
  const { id = '' } = useParams()
  const { data, error, reload } = useLoad(
    () => Promise.all([getQuestionnaire(id), listQuestions(id), listPartners()]),
    id,
  )
  const [editing, setEditing] = useState<Editing>(null)
  const [messages, setMessages] = useState<{ errors: string[]; ok?: string }>({ errors: [] })
  const [busy, setBusy] = useState(false)

  const [questionnaire, questions, partners] = data ?? [null, [], []]

  /** Lance une action, affiche l'erreur éventuelle, recharge. */
  async function run(action: () => Promise<void>, ok?: string) {
    setBusy(true)
    try {
      await action()
      setMessages({ errors: [], ok })
      setEditing(null)
      reload()
    } catch (err) {
      setMessages({ errors: [(err as Error).message] })
    } finally {
      setBusy(false)
    }
  }

  if (error)
    return (
      <AdminShell title="Questionnaire">
        <Messages errors={[error]} />
      </AdminShell>
    )
  if (!data)
    return (
      <AdminShell title="Questionnaire">
        <p>Chargement…</p>
      </AdminShell>
    )
  if (!questionnaire)
    return (
      <AdminShell title="Questionnaire introuvable">
        <Link to={ROUTES.adminEditeur} className="text-bleu underline">
          Retour aux questionnaires
        </Link>
      </AdminShell>
    )

  const reorder = (from: number, to: number) => run(() => savePositions(positionChanges(move(questions, from, to))))
  const nextPosition = questions.reduce((m, q) => Math.max(m, q.position), 0) + 1

  return (
    <AdminShell title={questionnaire.title}>
      <Link to={ROUTES.adminEditeur} className="inline-flex min-h-touch items-center text-bleu underline">
        ← Tous les questionnaires
      </Link>

      <Settings
        key={questionnaire.updated_at}
        q={questionnaire}
        partners={partners}
        busy={busy}
        onSave={(patch) => run(() => updateQuestionnaire(questionnaire.id, patch), 'Réglages enregistrés.')}
      />

      <Publication
        q={questionnaire}
        questions={questions}
        busy={busy}
        onPublish={() =>
          run(
            () => publishQuestionnaire(questionnaire),
            'Questionnaire en ligne. Les autres de la même cible sont fermés.',
          )
        }
        onStatus={(status) =>
          run(
            () => updateQuestionnaire(questionnaire.id, { status }),
            status === 'closed' ? 'Questionnaire fermé.' : 'Questionnaire repassé en brouillon.',
          )
        }
      />

      <Messages errors={messages.errors} ok={messages.ok} />

      <section className="space-y-3" aria-labelledby="questions-title">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="questions-title" className="me-auto text-lg font-bold text-bleu">
            Questions ({questions.filter((q) => q.active).length} actives)
          </h2>
          <Link
            to={`${ROUTES.adminEditeur}/${questionnaire.id}/apercu`}
            className="inline-flex min-h-touch items-center rounded-md border-2 border-bleu px-4 font-semibold text-bleu"
          >
            Aperçu
          </Link>
        </div>

        <ol className="space-y-4">
          {questions.map((q, i) => (
            <li key={q.id}>
              {editing?.question?.id === q.id ? (
                <QuestionForm
                  question={q}
                  mode={editing.mode}
                  onCancel={() => setEditing(null)}
                  onSave={(v) =>
                    run(
                      () => (editing.mode === 'replace' ? replaceQuestion(q, v) : updateQuestion(q.id, v)),
                      editing.mode === 'replace'
                        ? 'Nouvelle question créée, l’ancienne est désactivée.'
                        : 'Question enregistrée.',
                    )
                  }
                />
              ) : (
                <QuestionCard
                  q={q}
                  number={i + 1}
                  first={i === 0}
                  last={i === questions.length - 1}
                  busy={busy}
                  onUp={() => reorder(i, i - 1)}
                  onDown={() => reorder(i, i + 1)}
                  onEdit={() => setEditing({ mode: 'edit', question: q })}
                  onReplace={() => setEditing({ mode: 'replace', question: q })}
                  onToggle={() =>
                    run(
                      () => setQuestionActive(q.id, !q.active),
                      q.active ? 'Question désactivée : elle n’est plus posée.' : 'Question réactivée.',
                    )
                  }
                  onDelete={() => run(() => deleteQuestion(q.id), 'Question supprimée.')}
                />
              )}
            </li>
          ))}
        </ol>

        {editing?.mode === 'create' ? (
          <QuestionForm
            mode="create"
            onCancel={() => setEditing(null)}
            onSave={(v) => run(() => createQuestion(questionnaire.id, nextPosition, v), 'Question ajoutée.')}
          />
        ) : (
          <Button onClick={() => setEditing({ mode: 'create' })} disabled={busy}>
            + Ajouter une question
          </Button>
        )}
      </section>
    </AdminShell>
  )
}

function QuestionCard({
  q,
  number,
  first,
  last,
  busy,
  onUp,
  onDown,
  onEdit,
  onReplace,
  onToggle,
  onDelete,
}: {
  q: EditorQuestion
  number: number
  first: boolean
  last: boolean
  busy: boolean
  onUp: () => void
  onDown: () => void
  onEdit: () => void
  onReplace: () => void
  onToggle: () => void
  onDelete: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <Card number={number} className={q.active ? '' : 'opacity-70'}>
      <div className="flex gap-2">
        <div className="min-w-0 flex-1 space-y-1 pt-2">
          <p className="font-bold text-bleu">{q.label.fr}</p>
          <p className="flex flex-wrap gap-2 text-sm text-gris">
            <span>{QUESTION_TYPE_LABELS[q.type]}</span>
            {q.required && <span>· obligatoire</span>}
            <span>· {q.answers} réponse(s)</span>
            {!q.active && <span className="font-semibold text-alerte">· désactivée</span>}
            {q.replaces_question_id && <span>· remplace une ancienne question</span>}
          </p>
          {q.options.length > 0 && <p className="text-sm">{q.options.map((o) => o.label.fr).join(' · ')}</p>}
        </div>
        <div className="flex flex-col">
          <button
            type="button"
            aria-label={`Monter la question ${number}`}
            disabled={first || busy}
            onClick={onUp}
            className="size-touch rounded-md text-bleu hover:bg-creme disabled:opacity-30"
          >
            ▲
          </button>
          <button
            type="button"
            aria-label={`Descendre la question ${number}`}
            disabled={last || busy}
            onClick={onDown}
            className="size-touch rounded-md text-bleu hover:bg-creme disabled:opacity-30"
          >
            ▼
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={onEdit} disabled={busy}>
          Modifier
        </Button>
        {q.answers > 0 && (
          <Button variant="secondary" onClick={onReplace} disabled={busy}>
            Remplacer
          </Button>
        )}
        <Button variant="ghost" onClick={onToggle} disabled={busy}>
          {q.active ? 'Désactiver' : 'Réactiver'}
        </Button>
        {q.answers === 0 &&
          (confirmDelete ? (
            <span className="flex flex-wrap items-center gap-2">
              <span>Supprimer pour de bon ?</span>
              <Button variant="primary" onClick={onDelete} disabled={busy}>
                Oui, supprimer
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Non
              </Button>
            </span>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
              Supprimer
            </Button>
          ))}
      </div>
    </Card>
  )
}

function Settings({
  q,
  partners,
  busy,
  onSave,
}: {
  q: QuestionnaireRow
  partners: { id: string; name: string }[]
  busy: boolean
  onSave: (patch: Partial<QuestionnaireRow>) => void
}) {
  const [title, setTitle] = useState(q.title)
  const [partner, setPartner] = useState(q.partner_id ?? '')
  const [opens, setOpens] = useState(q.opens_on ?? '')
  const [closes, setCloses] = useState(q.closes_on ?? '')
  const [errors, setErrors] = useState<string[]>([])
  return (
    <details className="rounded-lg border border-ligne bg-blanc p-4">
      <summary className="min-h-touch cursor-pointer content-center font-bold text-bleu">Réglages</summary>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          const errs = []
          if (!title.trim()) errs.push('Le titre est obligatoire.')
          if (opens && closes && opens > closes) errs.push('La date de fin doit suivre la date de début.')
          setErrors(errs)
          if (!errs.length)
            onSave({
              title: title.trim(),
              partner_id: partner || null,
              opens_on: opens || null,
              closes_on: closes || null,
            })
        }}
      >
        <TextField label="Titre" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        <SelectField label="Pour qui ?" value={partner} onChange={(e) => setPartner(e.target.value)}>
          <option value="">Tous les partenaires</option>
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Ouvert à partir du (facultatif)"
          type="date"
          value={opens}
          onChange={(e) => setOpens(e.target.value)}
        />
        <TextField
          label="Fermé après le (facultatif)"
          type="date"
          value={closes}
          onChange={(e) => setCloses(e.target.value)}
        />
        <div className="sm:col-span-2">
          <Messages errors={errors} />
        </div>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={busy}>
            Enregistrer les réglages
          </Button>
        </div>
      </form>
    </details>
  )
}

function Publication({
  q,
  questions,
  busy,
  onPublish,
  onStatus,
}: {
  q: QuestionnaireRow
  questions: EditorQuestion[]
  busy: boolean
  onPublish: () => void
  onStatus: (s: 'draft' | 'closed') => void
}) {
  const problems = publishProblems(questions)
  return (
    <section className="space-y-3 rounded-lg bg-creme p-4" aria-label="Publication">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-bleu">Statut :</span>
        <StatusBadge status={q.status} />
      </div>
      {q.status === 'published' && (
        <p className="rounded-md border-s-4 border-orange bg-blanc p-3">
          Ce questionnaire est en ligne : chaque modification est visible tout de suite par les familles.
        </p>
      )}
      {q.status !== 'published' && problems.length > 0 && <Messages errors={problems} />}
      <div className="flex flex-wrap gap-2">
        {q.status !== 'published' && (
          <Button onClick={onPublish} disabled={busy || problems.length > 0}>
            Publier
          </Button>
        )}
        {q.status === 'published' && (
          <Button variant="secondary" onClick={() => onStatus('closed')} disabled={busy}>
            Fermer
          </Button>
        )}
        {q.status !== 'draft' && (
          <Button variant="ghost" onClick={() => onStatus('draft')} disabled={busy}>
            Repasser en brouillon
          </Button>
        )}
      </div>
      {q.status !== 'published' && (
        <p className="text-sm text-gris">
          Publier met en ligne ce questionnaire et ferme celui qui était en ligne pour la même cible.
        </p>
      )}
    </section>
  )
}

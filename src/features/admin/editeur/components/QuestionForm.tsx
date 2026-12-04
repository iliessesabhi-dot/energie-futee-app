import { useState, type FormEvent } from 'react'
import { Button } from '../../../../ui'
import type { QuestionType } from '../../../../types/domain'
import type { EditorQuestion, QuestionValues } from '../lib/api'
import { checkDraft, needsOptions, QUESTION_TYPE_LABELS, uniqueValue, type QuestionDraft } from '../lib/rules'
import { Checkbox, Messages, SelectField, TextField } from './Field'
import { I18nFields } from './I18nFields'

export type FormMode = 'create' | 'edit' | 'replace'

const empty: QuestionDraft = {
  type: 'single',
  label: {},
  help: {},
  options: [
    { value: 'oui', label: { fr: 'Oui' } },
    { value: 'non', label: { fr: 'Non' } },
  ],
  required: false,
  max_length: 280,
}

function toDraft(q: EditorQuestion): QuestionDraft {
  return {
    type: q.type,
    label: { ...q.label },
    help: { ...q.help },
    options: q.options.map((o) => ({ value: o.value, label: { ...o.label } })),
    required: q.required,
    max_length: q.max_length,
  }
}

/**
 * Formulaire d'une question.
 * - edit d'une question avec réponses : type figé, options existantes non supprimables ;
 *   on corrige la forme, pas le sens (sinon « Remplacer »).
 * - replace : nouvelle question pré-remplie, tout est modifiable ; l'ancienne sera désactivée.
 */
export function QuestionForm({
  question,
  mode,
  onSave,
  onCancel,
}: {
  question?: EditorQuestion
  mode: FormMode
  onSave: (v: QuestionValues) => Promise<void>
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<QuestionDraft>(question ? toDraft(question) : empty)
  const [newOption, setNewOption] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const locked = mode === 'edit' && question && question.answers > 0
  const savedValues = new Set(mode === 'edit' && question ? question.options.map((o) => o.value) : [])

  const set = (patch: Partial<QuestionDraft>) => setDraft((d) => ({ ...d, ...patch }))

  function addOption() {
    const label = newOption.trim()
    if (!label) return
    const value = uniqueValue(
      label,
      draft.options.map((o) => o.value),
    )
    set({ options: [...draft.options, { value, label: { fr: label } }] })
    setNewOption('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const res = checkDraft(
      draft,
      locked && question ? { type: question.type, optionValues: question.options.map((o) => o.value) } : undefined,
    )
    setErrors(res.errors)
    if (!res.value) return
    setBusy(true)
    try {
      await onSave(res.value)
    } catch (err) {
      setErrors([(err as Error).message])
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border-2 border-bleu bg-blanc p-4">
      <h3 className="text-lg font-bold text-bleu">
        {mode === 'create' ? 'Nouvelle question' : mode === 'edit' ? 'Modifier la question' : 'Remplacer la question'}
      </h3>
      {locked && (
        <p className="rounded-md border-s-4 border-orange bg-creme p-3">
          Cette question a déjà <strong>{question.answers} réponse(s)</strong>. Corrigez la forme (fautes, traductions)
          mais pas le sens. Pour changer le sens, utilisez « Remplacer ».
        </p>
      )}
      {mode === 'replace' && (
        <p className="rounded-md border-s-4 border-bleu bg-bleu-clair/40 p-3">
          Une nouvelle question prend la place de l’ancienne. L’ancienne est désactivée, ses réponses sont gardées.
        </p>
      )}

      <SelectField
        label="Type de question"
        value={draft.type}
        disabled={!!locked}
        onChange={(e) => set({ type: e.target.value as QuestionType })}
      >
        {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => (
          <option key={t} value={t}>
            {QUESTION_TYPE_LABELS[t]}
          </option>
        ))}
      </SelectField>

      <I18nFields label="Question" value={draft.label} onChange={(label) => set({ label })} />
      <I18nFields
        label="Aide sous la question"
        required={false}
        value={draft.help}
        onChange={(help) => set({ help })}
      />

      {needsOptions(draft.type) && (
        <fieldset className="space-y-3">
          <legend className="font-semibold text-bleu">Réponses possibles</legend>
          {draft.options.map((o, i) => (
            <div key={o.value} className="space-y-2 rounded-md bg-creme p-3">
              <I18nFields
                label={`Réponse ${i + 1}`}
                value={o.label}
                onChange={(label) => set({ options: draft.options.map((x, j) => (j === i ? { ...x, label } : x)) })}
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-gris">Valeur enregistrée : {o.value}</span>
                {!(locked && savedValues.has(o.value)) && (
                  <Button variant="ghost" onClick={() => set({ options: draft.options.filter((_, j) => j !== i) })}>
                    Retirer
                  </Button>
                )}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-48 flex-1">
              <TextField
                label="Ajouter une réponse (français)"
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addOption()
                  }
                }}
              />
            </div>
            <Button variant="secondary" onClick={addOption}>
              Ajouter
            </Button>
          </div>
        </fieldset>
      )}

      {draft.type === 'text' && (
        <TextField
          label="Nombre de caractères maximum"
          type="number"
          min={1}
          max={280}
          value={draft.max_length}
          onChange={(e) => set({ max_length: Number(e.target.value) })}
          hint="280 au plus. Rappel : jamais de nom, téléphone ou adresse dans les réponses."
        />
      )}

      <Checkbox label="Réponse obligatoire" checked={draft.required} onChange={(required) => set({ required })} />

      <Messages errors={errors} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {mode === 'replace' ? 'Créer la nouvelle question' : 'Enregistrer'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuler
        </Button>
      </div>
    </form>
  )
}

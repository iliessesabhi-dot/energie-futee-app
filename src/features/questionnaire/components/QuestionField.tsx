// Lot C — champ de réponse d'une question, selon son type.
import { useTranslation } from 'react-i18next'
import { tr } from '../../../lib/i18n'
import {
  EQUIPMENT_IDS,
  type AnswerValue,
  type EquipmentId,
  type Faces3Value,
  type Lang,
  type Question,
} from '../../../types/domain'
import { EquipmentIcon } from '../../../ui'
import { toggleOption } from '../logic'

const isEquipmentId = (v: string): v is EquipmentId => (EQUIPMENT_IDS as readonly string[]).includes(v)

const FACES: { value: Faces3Value; emoji: string }[] = [
  { value: 'bad', emoji: '🙁' },
  { value: 'neutral', emoji: '😐' },
  { value: 'good', emoji: '🙂' },
]

const choiceClass = (selected: boolean) =>
  `flex min-h-touch w-full items-center gap-3 rounded-md border px-4 py-3 text-start text-lg font-semibold transition-colors ${
    selected ? 'border-bleu bg-bleu-clair/50 text-bleu' : 'border-ligne bg-blanc text-texte'
  }`

function Mark({ selected, round }: { selected: boolean; round?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-6 shrink-0 items-center justify-center border-2 text-sm text-blanc ${
        round ? 'rounded-pill' : 'rounded-sm'
      } ${selected ? 'border-bleu bg-bleu' : 'border-gris bg-blanc'}`}
    >
      {selected ? '✓' : ''}
    </span>
  )
}

export function QuestionField({
  question,
  value,
  lang,
  labelId,
  onChange,
}: {
  question: Question
  value: AnswerValue | undefined
  lang: Lang
  /** id du titre de la question, pour nommer le groupe */
  labelId: string
  onChange: (value: AnswerValue) => void
}) {
  const { t } = useTranslation('questionnaire')

  if (question.type === 'text') {
    const text = typeof value === 'string' ? value : ''
    return (
      <div className="space-y-2">
        <textarea
          aria-labelledby={labelId}
          aria-describedby={`${labelId}-privacy`}
          value={text}
          maxLength={question.max_length}
          rows={4}
          placeholder={t('textPlaceholder')}
          onChange={(e) => onChange(e.target.value)}
          className="w-full resize-none rounded-md border border-ligne bg-blanc p-3 text-base text-texte focus:border-bleu"
        />
        <p id={`${labelId}-privacy`} className="flex justify-between gap-3 text-sm text-gris">
          <span>{t('noPersonalData')}</span>
          <bdi dir="ltr" aria-hidden>
            {text.length}/{question.max_length}
          </bdi>
        </p>
      </div>
    )
  }

  if (question.type === 'faces3') {
    return (
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-3 gap-3">
        {FACES.map((f) => {
          const selected = value === f.value
          return (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(f.value)}
              className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-md border p-2 text-lg font-semibold transition-colors ${
                selected ? 'border-bleu bg-bleu-clair/50 text-bleu' : 'border-ligne bg-blanc text-texte'
              }`}
            >
              <span aria-hidden className="text-4xl leading-none">
                {f.emoji}
              </span>
              {t(`faces.${f.value}`)}
            </button>
          )
        })}
      </div>
    )
  }

  const multiple = question.type === 'multiple'
  return (
    <div role={multiple ? 'group' : 'radiogroup'} aria-labelledby={labelId} className="space-y-3">
      {multiple && <p className="text-gris">{t('multipleHint')}</p>}
      {question.options.map((o) => {
        const selected = multiple ? Array.isArray(value) && value.includes(o.value) : value === o.value
        return (
          <button
            key={o.value}
            type="button"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected}
            onClick={() => onChange(multiple ? toggleOption(question, value, o.value) : o.value)}
            className={choiceClass(selected)}
          >
            <Mark selected={selected} round={!multiple} />
            {isEquipmentId(o.value) && <EquipmentIcon id={o.value} className="size-7 shrink-0 text-bleu" />}
            <span>{tr(o.label, lang)}</span>
          </button>
        )
      })}
    </div>
  )
}

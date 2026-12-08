import { useId, useState } from 'react'
import { LANGS, LANGUAGE_INFO } from '../../../../lib/languages'
import type { Lang } from '../../../../types/domain'
import { MAX_TEXT_LENGTH } from '../lib/rules'

type Value = Partial<Record<Lang, string>>

/**
 * Saisie d'un texte en 4 langues. Le français est obligatoire et toujours visible ;
 * les traductions sont repliées (le lot F ou l'équipe les complète).
 */
export function I18nFields({
  label,
  value,
  onChange,
  required = true,
}: {
  label: string
  value: Value
  onChange: (v: Value) => void
  required?: boolean
}) {
  const id = useId()
  const others = LANGS.filter((l) => l !== 'fr')
  const filled = others.filter((l) => value[l]?.trim()).length
  const [open, setOpen] = useState(false)
  const set = (lang: Lang, text: string) => onChange({ ...value, [lang]: text })
  return (
    <div className="space-y-2">
      <label htmlFor={`${id}-fr`} className="block font-semibold text-bleu">
        {label} {required ? '(français, obligatoire)' : '(français, facultatif)'}
      </label>
      <input
        id={`${id}-fr`}
        className="min-h-touch w-full rounded-sm border border-ligne bg-blanc px-3"
        value={value.fr ?? ''}
        maxLength={MAX_TEXT_LENGTH}
        onChange={(e) => set('fr', e.target.value)}
      />
      <button
        type="button"
        className="min-h-touch text-sm font-semibold text-bleu underline underline-offset-4"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Masquer les traductions' : `Traductions (${filled}/${others.length}, facultatives)`}
      </button>
      {open && (
        <div className="grid gap-2 sm:grid-cols-2">
          {others.map((lang) => (
            <label key={lang} className="block space-y-1">
              <span className="text-sm font-semibold text-gris">{LANGUAGE_INFO[lang].native}</span>
              <input
                lang={lang}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="min-h-touch w-full rounded-sm border border-ligne bg-blanc px-3"
                value={value[lang] ?? ''}
                maxLength={MAX_TEXT_LENGTH}
                placeholder={value.fr ? `Sinon : ${value.fr}` : ''}
                onChange={(e) => set(lang, e.target.value)}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

import { useTranslation } from 'react-i18next'
import { LANGS, LANGUAGE_INFO } from '../lib/languages'
import type { Lang } from '../types/domain'

/** Grille des 7 langues (cahier des charges V2) : drapeau + nom dans la langue. */
export function LanguagePicker({ onPick }: { onPick?: (lang: Lang) => void }) {
  const { t, i18n } = useTranslation()
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold text-bleu">{t('language.title')}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {LANGS.map((lang) => {
          const info = LANGUAGE_INFO[lang]
          const active = i18n.language === lang
          return (
            <button
              key={lang}
              type="button"
              lang={lang}
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              aria-pressed={active}
              onClick={() => {
                void i18n.changeLanguage(lang)
                onPick?.(lang)
              }}
              className={`flex min-h-touch items-center gap-2 rounded-md border-2 px-3 py-2 text-start font-semibold ${
                active ? 'border-orange bg-creme text-bleu' : 'border-ligne bg-blanc text-texte'
              }`}
            >
              <span aria-hidden className="flex w-8 justify-center text-2xl font-bold text-bleu">
                {info.flag}
              </span>
              <span>{info.native}</span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

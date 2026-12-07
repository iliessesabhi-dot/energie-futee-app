import { useTranslation } from 'react-i18next'
import { LANGS, LANGUAGE_INFO } from '../lib/languages'
import type { Lang } from '../types/domain'

/**
 * Grille des 7 langues (cahier des charges V2, maquette 1) : nom dans la langue + code gris, sans drapeau.
 * Toutes les cases ont la même mise en page, arabe compris (seul le nom est écrit de droite à gauche).
 */
export function LanguagePicker({ onPick }: { onPick?: (lang: Lang) => void }) {
  const { t, i18n } = useTranslation()
  return (
    <fieldset>
      <legend className="mb-2 text-lg font-semibold text-bleu">{t('language.title')}</legend>
      <div className="grid grid-cols-2 gap-2">
        {LANGS.map((lang) => {
          const info = LANGUAGE_INFO[lang]
          const active = i18n.language === lang
          return (
            <button
              key={lang}
              type="button"
              aria-pressed={active}
              onClick={() => {
                void i18n.changeLanguage(lang)
                onPick?.(lang)
              }}
              className={`flex min-h-touch items-center justify-between gap-2 rounded-md border px-3 py-2 text-start ${
                active
                  ? 'border-bleu bg-surface font-semibold text-bleu'
                  : 'border-ligne bg-blanc text-texte transition-colors hover:border-bleu'
              }`}
            >
              <span lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                {info.native}
              </span>
              <span aria-hidden className="text-xs text-gris">
                {info.short}
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

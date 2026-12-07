import { useTranslation } from 'react-i18next'
import { LANGS, LANGUAGE_INFO, isLang } from '../lib/languages'

/**
 * Sélecteur de langue compact, en haut de chaque écran : petit globe + liste déroulante.
 * C'est une vraie liste native (<select>) : elle s'ouvre bien sur téléphone et se lit au lecteur d'écran.
 * Le choix est gardé sur le téléphone (voir src/lib/i18n.ts) et change la langue sans quitter l'écran.
 */
export function LanguageMenu() {
  const { t, i18n } = useTranslation()
  const current = isLang(i18n.language) ? i18n.language : 'fr'
  return (
    <label className="relative flex min-h-touch shrink-0 items-center gap-1 rounded-md border border-ligne bg-blanc px-2 text-bleu focus-within:ring-2 focus-within:ring-bleu hover:border-bleu">
      <span className="sr-only">{t('language.title')}</span>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-5 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z" />
      </svg>
      <select
        value={current}
        onChange={(e) => void i18n.changeLanguage(e.target.value)}
        className="min-h-touch cursor-pointer appearance-none bg-transparent pe-4 text-sm font-semibold outline-none"
      >
        {LANGS.map((lang) => (
          <option key={lang} value={lang} lang={lang}>
            {LANGUAGE_INFO[lang].native}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="pointer-events-none absolute end-1.5 size-3"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </label>
  )
}

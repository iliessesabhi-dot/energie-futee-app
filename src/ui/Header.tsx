import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageMenu } from './LanguageMenu'

/**
 * En-tête clair (maquette 1) : fond de page, titre bleu en gras sur 2 lignes au plus.
 * - Sans `title` : en-tête d'accueil, fin liseré bleu en haut, logo et nom de l'app.
 * - `onBack` : bouton retour carré bordé (flèche inversée automatiquement en arabe).
 * - `end` : petite info à droite (« 2 / 7 », « T2 / T3 »), affichée en gris.
 */
export function Header({
  title,
  kicker,
  onBack,
  end,
}: {
  title?: ReactNode
  kicker?: ReactNode
  onBack?: () => void
  end?: ReactNode
}) {
  const { t } = useTranslation()
  const home = !title
  return (
    <header
      className={`sticky top-0 z-10 flex items-center gap-3 border-b border-ligne bg-fond/95 px-4 py-3 backdrop-blur ${
        home ? 'border-t-4 border-t-bleu' : ''
      }`}
    >
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t('actions.back')}
          className="flex size-touch shrink-0 items-center justify-center rounded-md border border-ligne bg-blanc text-bleu hover:border-bleu"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-5 rtl:-scale-x-100"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
      )}
      {home && <img src="/img/logo.webp" alt="" className="h-10 w-auto" />}
      <div className="min-w-0 flex-1">
        {kicker && <p className="text-sm text-gris">{kicker}</p>}
        {home ? (
          <p className="text-lg font-semibold text-bleu">{t('appName')}</p>
        ) : (
          <h1 className="line-clamp-2 text-xl leading-tight font-semibold text-bleu">{title}</h1>
        )}
      </div>
      {/* Les lots passaient du texte clair pour l'ancien bandeau bleu : on force le gris. */}
      {end && <div className="shrink-0 text-sm font-semibold text-gris *:text-gris!">{end}</div>}
      <LanguageMenu />
    </header>
  )
}

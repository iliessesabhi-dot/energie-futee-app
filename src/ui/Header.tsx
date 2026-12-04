import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Bandeau bleu (charte) : logo dans un cartouche blanc, titre blanc, sur-titre orange clair.
 * `onBack` affiche une flèche retour (inversée automatiquement en arabe).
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
  return (
    <header className="sticky top-0 z-10 flex items-center gap-3 bg-bleu px-4 py-3 text-blanc">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label={t('actions.back')}
          className="flex size-touch items-center justify-center rounded-md hover:bg-blanc/10"
        >
          <span aria-hidden className="text-2xl rtl:-scale-x-100">
            ←
          </span>
        </button>
      ) : (
        <span className="rounded-md bg-blanc p-1">
          <img src="/img/logo.webp" alt={t('appName')} className="h-10 w-auto" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {kicker && <p className="text-sm font-semibold text-orange-clair">{kicker}</p>}
        {title && <h1 className="truncate text-xl font-bold">{title}</h1>}
      </div>
      {end}
    </header>
  )
}

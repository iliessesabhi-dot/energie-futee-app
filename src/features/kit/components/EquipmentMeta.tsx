// Durée, outils et « à deux » d'un équipement : mêmes mots dans la liste de Mon kit et sur la fiche.
import { useTranslation } from 'react-i18next'
import { tr } from '../../../lib/i18n'
import type { Equipment, Lang } from '../../../types/domain'

/** « Environ 2 min · Sans outil » (ou les outils à prévoir). */
export function EffortLine({
  equipment,
  lang,
  className = '',
}: {
  equipment: Equipment
  lang: Lang
  className?: string
}) {
  const { t } = useTranslation('kit')
  const tools = equipment.tools ? tr(equipment.tools, lang) : t('noTool')
  return (
    <span className={className}>
      {t('duration', { n: equipment.minutes })} · {tools}
    </span>
  )
}

export function TwoPeopleBadge({ className = '' }: { className?: string }) {
  const { t } = useTranslation('kit')
  return (
    <span
      className={`inline-block rounded-sm bg-bleu-clair/50 px-2 py-0.5 text-sm font-semibold text-bleu ${className}`}
    >
      {t('twoPeople')}
    </span>
  )
}

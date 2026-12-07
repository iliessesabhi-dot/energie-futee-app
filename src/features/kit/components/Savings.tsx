// Économie estimée : chiffres FICTIFS tant que economies.fictitious est vrai, d'où le badge « Exemple ».
import { useTranslation } from 'react-i18next'
import { economies, estimateSavings, getEquipment } from '../../../lib/content'
import { isCollective } from '../../../lib/heating'
import { type EquipmentId, type HeatingType, type HousingSize } from '../../../types/domain'

export function ExampleBadge() {
  const { t } = useTranslation('common')
  return <span className="rounded-sm bg-surface px-2 py-0.5 text-xs text-gris">{t('example')}</span>
}

export function Savings({
  installed,
  housing,
  heating = null,
}: {
  installed: EquipmentId[]
  housing: HousingSize
  heating?: HeatingType | null
}) {
  const { t } = useTranslation('kit')
  const collective = isCollective(heating)
  const amount = estimateSavings(installed, housing, heating)
  // En chauffage de l'immeuble, les équipements de chauffage ne comptent pas dans l'économie en euros
  const counted = collective ? installed.filter((id) => !getEquipment(id)?.heating) : installed
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold text-gris">{t(collective ? 'savings.titleCollective' : 'savings.title')}</p>
        {economies.fictitious && <ExampleBadge />}
      </div>
      {counted.length === 0 ? (
        <p className="text-lg font-semibold text-bleu">{t(collective ? 'savings.emptyCollective' : 'savings.empty')}</p>
      ) : (
        <p className="text-2xl font-semibold tabular-nums text-bleu" data-testid="savings-amount">
          {t('savings.amount', { amount })}
        </p>
      )}
      <p className="text-sm text-gris">{economies.fictitious ? t('savings.exampleHint') : t('savings.subtitle')}</p>
    </div>
  )
}

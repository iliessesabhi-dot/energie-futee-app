// Économie estimée : chiffres FICTIFS tant que economies.fictitious est vrai, d'où le badge « Exemple ».
import { useTranslation } from 'react-i18next'
import { economies, estimateSavings } from '../../../lib/content'
import { EQUIPMENT_IDS, type EquipmentId, type HousingSize } from '../../../types/domain'

export function ExampleBadge() {
  const { t } = useTranslation('common')
  return (
    <span className="rounded-pill border border-orange-fonce bg-blanc px-2 py-0.5 text-xs font-bold text-orange-fonce uppercase">
      {t('example')}
    </span>
  )
}

export function Savings({ installed, housing }: { installed: EquipmentId[]; housing: HousingSize }) {
  const { t } = useTranslation('kit')
  const amount = estimateSavings(installed, housing)
  const potential = estimateSavings([...EQUIPMENT_IDS], housing)
  return (
    <div>
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold text-gris">{t('savings.title')}</p>
        {economies.fictitious && <ExampleBadge />}
      </div>
      <p className="text-2xl font-bold text-bleu" data-testid="savings-amount">
        {t('savings.amount', { amount })}
      </p>
      {installed.length < EQUIPMENT_IDS.length && (
        <p className="text-sm text-gris">{t('savings.potential', { amount: potential })}</p>
      )}
      <p className="text-sm text-gris">{economies.fictitious ? t('savings.exampleHint') : t('savings.subtitle')}</p>
    </div>
  )
}

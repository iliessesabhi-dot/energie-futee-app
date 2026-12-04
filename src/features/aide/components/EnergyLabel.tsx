// Étiquette énergie A à G, dessinée avec les couleurs de la charte (pas de couleur en dur, voir AGENTS.md).
import { tr } from '../../../lib/i18n'
import type { EcoContent, Lang } from '../../../types/domain'
import { useTranslation } from 'react-i18next'

type EnergyClass = EcoContent['energyLabel']['classes'][number]['class']

const ENERGY_CLASSES: readonly EnergyClass[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

// Du vert (sobre) au rouge (énergivore). Texte blanc seulement sur les fonds assez sombres ;
// sur `orange` la lettre est grande et grasse (≥ 18,7 px gras), donc lisible.
const BAR: Record<EnergyClass, string> = {
  A: 'bg-ok text-blanc',
  B: 'bg-ok/75 text-blanc',
  C: 'bg-orange-clair/60 text-texte',
  D: 'bg-orange-clair text-texte',
  E: 'bg-orange text-blanc',
  F: 'bg-orange-fonce text-blanc',
  G: 'bg-alerte text-blanc',
}

export function EnergyLabel({ content, lang }: { content: EcoContent['energyLabel']; lang: Lang }) {
  const { t } = useTranslation('ecogestes')
  const explained = content.classes.filter((c) => tr(c.text, lang))
  return (
    <div className="space-y-3">
      {tr(content.intro, lang) && <p>{tr(content.intro, lang)}</p>}
      <ul aria-label={t('energyLabel.scale')} className="space-y-1" dir="ltr">
        {ENERGY_CLASSES.map((c, i) => (
          <li
            key={c}
            className={`flex h-8 items-center rounded-e-pill ps-3 text-lg font-bold ${BAR[c]}`}
            style={{ width: `${46 + i * 8}%` }}
          >
            {c}
          </li>
        ))}
      </ul>
      <p className="text-sm text-gris">{t('energyLabel.scale')}</p>
      {explained.map((c) => (
        <p key={c.class}>{tr(c.text, lang)}</p>
      ))}
    </div>
  )
}

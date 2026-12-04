// Étiquette énergie A à G (pas de couleur en dur : tokens classe-a à classe-g de src/ui/theme.css).
import { tr } from '../../../lib/i18n'
import type { EcoContent, Lang } from '../../../types/domain'
import { useTranslation } from 'react-i18next'

type EnergyClass = EcoContent['energyLabel']['classes'][number]['class']

const ENERGY_CLASSES: readonly EnergyClass[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

// Couleurs officielles de l'étiquette UE (tokens du lot 0). Lettre foncée sur C, D, E ;
// blanche, grande et grasse sur A, B, F, G (règle du lot 0).
const BAR: Record<EnergyClass, string> = {
  A: 'bg-classe-a text-blanc',
  B: 'bg-classe-b text-blanc',
  C: 'bg-classe-c text-texte',
  D: 'bg-classe-d text-texte',
  E: 'bg-classe-e text-texte',
  F: 'bg-classe-f text-blanc',
  G: 'bg-classe-g text-blanc',
}

export function EnergyLabel({ content, lang }: { content: EcoContent['energyLabel']; lang: Lang }) {
  const { t } = useTranslation('ecogestes')
  // L'intro est une phrase d'explication ; on ne répète pas le titre si le contenu le reprend
  const intro = tr(content.intro, lang)
  const showIntro = intro && intro !== t('energyLabel.title')
  const explained = content.classes.filter((c) => tr(c.text, lang))
  return (
    <div className="space-y-3">
      {showIntro && <p>{intro}</p>}
      <ul aria-label={t('energyLabel.scale')} className="space-y-1" dir="ltr">
        {ENERGY_CLASSES.map((c, i) => (
          <li
            key={c}
            className={`flex h-8 items-center rounded-e-pill ps-3 text-xl font-bold ${BAR[c]}`}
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

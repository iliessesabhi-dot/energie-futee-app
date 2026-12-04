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
  // Une seule phrase courte à côté des barres (maquette 1). Si le contenu reprend le titre, on prend l'échelle.
  const intro = tr(content.intro, lang)
  const sentence = intro && intro !== t('energyLabel.title') ? intro : t('energyLabel.scale')
  const textOf = (c: EnergyClass) => tr(content.classes.find((x) => x.class === c)?.text, lang)
  return (
    <div className="grid grid-cols-2 items-center gap-3">
      <ul className="space-y-1" dir="ltr">
        {ENERGY_CLASSES.map((c, i) => (
          <li
            key={c}
            className={`flex h-7 items-center rounded-e-sm ps-2 text-lg font-semibold ${BAR[c]}`}
            style={{ width: `${46 + i * 9}%` }}
          >
            {c}
            {/* Phrase de chaque classe : lue par les lecteurs d'écran, pas affichée (une idée par écran) */}
            {textOf(c) && <span className="sr-only">{` : ${textOf(c)}`}</span>}
          </li>
        ))}
      </ul>
      <p className="text-base">{sentence}</p>
    </div>
  )
}

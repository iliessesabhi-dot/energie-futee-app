// « Le geste de la semaine » : un geste par semaine, le même pour tout le monde (pas d'aléatoire),
// choisi parmi ceux de la saison, des équipements posés et du type de chauffage.
import { isCollective } from '../../../lib/heating'
import type { EcoTip, EquipmentId, HeatingType } from '../../../types/domain'

/** Mai à septembre : été ; octobre à avril : hiver. */
export function seasonOf(date: Date): 'winter' | 'summer' {
  const m = date.getMonth() // 0 = janvier
  return m >= 4 && m <= 8 ? 'summer' : 'winter'
}

const MS_PER_DAY = 86_400_000

/** Nombre de semaines (qui commencent le lundi) depuis le lundi 5 janvier 1970, en date locale. */
export function weekIndex(date: Date): number {
  // Dates locales passées en UTC : pas de décalage d'heure d'été
  const days = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(1970, 0, 5)) / MS_PER_DAY
  return Math.floor(days / 7)
}

export interface WeeklyTipContext {
  date: Date
  installed: readonly EquipmentId[]
  heating: HeatingType | null
}

export function pickWeeklyTip(tips: EcoTip[], ctx: WeeklyTipContext): EcoTip {
  const season = seasonOf(ctx.date)
  const eligibles = tips.filter(
    (tip) =>
      (!tip.season || tip.season === season) &&
      (!tip.equipment || ctx.installed.includes(tip.equipment)) &&
      !(tip.heatingControl && isCollective(ctx.heating)),
  )
  if (eligibles.length === 0) return tips[0]
  return eligibles[weekIndex(ctx.date) % eligibles.length]
}

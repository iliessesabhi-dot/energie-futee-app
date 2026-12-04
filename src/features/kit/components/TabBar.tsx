// Barre d'onglets du bas (maquette 1) : Mon kit, Dépannage, Écogestes.
// À remonter dans src/ui si les lots B et C en ont besoin (demande faite au lot 0).
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { ROUTES } from '../../../routes'
import { UiIcon, type UiIconName } from './icons'

const TABS: { to: string; icon: UiIconName; label: string }[] = [
  { to: ROUTES.kit, icon: 'kit', label: 'nav.kit' },
  { to: ROUTES.aide, icon: 'help', label: 'nav.aide' },
  { to: ROUTES.ecogestes, icon: 'leaf', label: 'nav.ecogestes' },
]

export function TabBar() {
  const { t } = useTranslation('common')
  return (
    <nav className="sticky bottom-0 grid grid-cols-3 border-t border-ligne bg-blanc px-2 pt-1 pb-3">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex min-h-touch flex-col items-center justify-center gap-0.5 rounded-md text-sm font-semibold ${
              isActive ? 'text-bleu' : 'text-gris'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`rounded-md px-3 py-0.5 ${isActive ? 'bg-bleu-clair' : ''}`}>
                <UiIcon name={tab.icon} />
              </span>
              {t(tab.label)}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

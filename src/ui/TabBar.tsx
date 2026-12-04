// Barre d'onglets du bas (maquette 1) : Mon kit, Dépannage, Écogestes.
// Partagée par les lots A, B et C. À placer dans le `footer` de <Screen>.
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { ROUTES } from '../routes'

type TabIcon = 'kit' | 'help' | 'leaf'

const PATHS: Record<TabIcon, string> = {
  // boîte du kit
  kit: 'M3 8l9-5 9 5v8l-9 5-9-5V8zm9 5l9-5M12 13v8M12 13L3 8',
  // bulle avec point d'interrogation
  help: 'M12 21a9 9 0 1 0-9-9c0 1.6.4 3.1 1.2 4.4L3 21l4.6-1.2A9 9 0 0 0 12 21zm-2.5-11.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01',
  // feuille
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8',
}

function Icon({ name }: { name: TabIcon }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}

const TABS: { to: string; icon: TabIcon; label: string }[] = [
  { to: ROUTES.kit, icon: 'kit', label: 'nav.kit' },
  { to: ROUTES.aide, icon: 'help', label: 'nav.aide' },
  { to: ROUTES.ecogestes, icon: 'leaf', label: 'nav.ecogestes' },
]

export function TabBar() {
  const { t } = useTranslation('common')
  return (
    <nav
      aria-label={t('nav.label')}
      className="sticky bottom-0 grid grid-cols-3 border-t border-ligne bg-blanc px-2 pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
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
                <Icon name={tab.icon} />
              </span>
              {t(tab.label)}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

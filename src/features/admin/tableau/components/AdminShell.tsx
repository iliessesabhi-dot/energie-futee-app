import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { ROUTES } from '../../../../routes'
import type { StaffMember } from '../../../../types/domain'

/** Gabarit du back-office : bandeau bleu, menu, contenu large (ordinateur d'abord, lisible sur téléphone). */
export function AdminShell({
  staff,
  partnerName,
  onSignOut,
  children,
}: {
  staff?: StaffMember
  partnerName?: string
  onSignOut?: () => void
  children: ReactNode
}) {
  const isAssoc = staff?.role === 'association'
  const links = staff
    ? [
        { to: ROUTES.admin, label: 'Tableau de bord', end: true },
        ...(isAssoc
          ? [
              { to: ROUTES.adminReponses, label: 'Remarques', end: false },
              { to: ROUTES.adminEditeur, label: 'Questionnaires', end: false },
              { to: ROUTES.adminPartenaires, label: 'Partenaires', end: false },
            ]
          : []),
      ]
    : []
  const roleText = !staff
    ? ''
    : staff.is_superadmin
      ? 'Super-admin'
      : isAssoc
        ? 'Association'
        : (partnerName ?? 'Partenaire')

  return (
    <div className="min-h-dvh bg-fond">
      <header className="bg-bleu text-blanc print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <a href={ROUTES.admin} className="flex items-center gap-3">
            <span className="rounded-md bg-blanc p-1">
              <img src="/img/logo.webp" alt="" className="h-9 w-auto" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-orange-clair">Énergie Futée</span>
              <span className="block text-lg font-bold leading-tight">Back-office</span>
            </span>
          </a>
          {links.length > 0 && (
            <nav aria-label="Menu du back-office" className="flex flex-wrap gap-1">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `flex min-h-touch items-center rounded-md px-3 font-semibold ${
                      isActive ? 'bg-blanc text-bleu' : 'text-blanc hover:bg-blanc/10'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
          )}
          {staff && (
            <div className="ms-auto flex items-center gap-3">
              <span className="text-end text-sm">
                <span className="block font-semibold text-orange-clair">{roleText}</span>
                <span className="block text-bleu-clair">{staff.email}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-touch rounded-md border border-blanc/60 px-3 font-semibold hover:bg-blanc/10"
              >
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 print:max-w-none print:p-0">{children}</main>
    </div>
  )
}

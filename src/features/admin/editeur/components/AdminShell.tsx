import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { ROUTES } from '../../../../routes'

const tab = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-touch items-center rounded-md px-3 font-semibold ${
    isActive ? 'bg-blanc text-bleu' : 'text-blanc hover:bg-blanc/10'
  }`

/** Gabarit du back-office de l'éditeur : bandeau bleu, onglets, colonne plus large que l'app mobile. */
export function AdminShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-fond">
      <header className="bg-bleu text-blanc">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-2">
          <Link to={ROUTES.admin} className="me-auto flex min-h-touch items-center gap-2 font-bold">
            <span className="rounded-md bg-blanc p-1">
              <img src="/img/logo.webp" alt="" className="h-8 w-auto" />
            </span>
            Back-office
          </Link>
          <nav aria-label="Back-office" className="flex flex-wrap gap-1">
            <NavLink to={ROUTES.admin} end className={tab}>
              Tableau de bord
            </NavLink>
            <NavLink to={ROUTES.adminEditeur} className={tab}>
              Questionnaires
            </NavLink>
            <NavLink to={ROUTES.adminPartenaires} end className={tab}>
              Partenaires et QR
            </NavLink>
            <NavLink to={`${ROUTES.adminPartenaires}/comptes`} className={tab}>
              Comptes
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        <h1 className="text-xl font-bold text-bleu">{title}</h1>
        {children}
      </main>
    </div>
  )
}

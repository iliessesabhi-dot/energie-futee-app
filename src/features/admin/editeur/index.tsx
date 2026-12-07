// Lot E — éditeur de questionnaires, partenaires, QR codes et comptes du back-office.
// Monté par src/App.tsx sur /admin/questionnaires/* et /admin/partenaires/*.
//   /admin/questionnaires            liste et création
//   /admin/questionnaires/:id        éditeur (questions, ordre, publication)
//   /admin/questionnaires/:id/apercu aperçu dans les 7 langues
//   /admin/partenaires               structures et QR codes
//   /admin/partenaires/comptes       « Créer un compte » et accès
import { Link, Route, Routes, useLocation } from 'react-router'
import { supabase } from '../../../lib/supabase'
import { ROUTES } from '../../../routes'
import { ChangePasswordScreen } from '../auth/ChangePasswordScreen'
import { AdminShell } from './components/AdminShell'
import { useStaff } from './lib/useStaff'
import { Accounts } from './screens/Accounts'
import { Partners } from './screens/Partners'
import { Preview } from './screens/Preview'
import { QuestionnaireEdit } from './screens/QuestionnaireEdit'
import { QuestionnairesList } from './screens/QuestionnairesList'

export default function EditeurRoutes() {
  const staff = useStaff()
  const { pathname } = useLocation()

  if (staff.status === 'loading')
    return (
      <AdminShell title="Back-office">
        <p>Chargement…</p>
      </AdminShell>
    )
  if (staff.status === 'must-change-password')
    return (
      <AdminShell title="Mot de passe provisoire">
        <ChangePasswordScreen email={staff.email} onSignOut={() => void supabase.auth.signOut()} />
      </AdminShell>
    )
  if (staff.status !== 'ready' || staff.me.role !== 'association')
    return (
      <AdminShell title="Accès réservé">
        <p>
          {staff.status === 'signed-out'
            ? 'Connectez-vous pour accéder à cette page.'
            : 'Cette page est réservée aux admins de l’association.'}
        </p>
        <Link to={ROUTES.admin} className="inline-flex min-h-touch items-center font-semibold text-bleu underline">
          Aller à la page de connexion et au tableau de bord
        </Link>
      </AdminShell>
    )

  if (pathname.startsWith(ROUTES.adminPartenaires))
    return (
      <Routes>
        <Route path="comptes" element={<Accounts me={staff.me} />} />
        <Route path="*" element={<Partners />} />
      </Routes>
    )

  return (
    <Routes>
      <Route path=":id/apercu" element={<Preview />} />
      <Route path=":id" element={<QuestionnaireEdit />} />
      <Route path="*" element={<QuestionnairesList />} />
    </Routes>
  )
}

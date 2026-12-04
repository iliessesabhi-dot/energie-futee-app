import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router'
import { storage } from './lib/storage'
import { ROUTES } from './routes'
import KitRoutes from './features/kit'
import AideRoutes from './features/aide'
import QuestionnaireRoutes from './features/questionnaire'

// Le back-office est chargé à part : le parcours bénéficiaire reste léger sur les vieux téléphones.
const TableauRoutes = lazy(() => import('./features/admin/tableau'))
const EditeurRoutes = lazy(() => import('./features/admin/editeur'))

/** /b/<code> et /q/<code> : retient le partenaire sur le téléphone puis redirige. */
function RememberPartner({ to }: { to: string }) {
  const { partner } = useParams()
  if (partner && /^[a-z0-9][a-z0-9-]{1,31}$/.test(partner)) storage.set('partner', partner)
  return <Navigate to={to} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path={ROUTES.qrKit} element={<RememberPartner to={ROUTES.accueil} />} />
          <Route path={ROUTES.qrQuestionnaire} element={<RememberPartner to={ROUTES.questionnaire} />} />
          <Route path="/aide/*" element={<AideRoutes />} />
          <Route path="/ecogestes/*" element={<AideRoutes />} />
          <Route path="/q/*" element={<QuestionnaireRoutes />} />
          <Route path="/q" element={<QuestionnaireRoutes />} />
          <Route path="/admin/questionnaires/*" element={<EditeurRoutes />} />
          <Route path="/admin/partenaires/*" element={<EditeurRoutes />} />
          <Route path="/admin/*" element={<TableauRoutes />} />
          <Route path="/*" element={<KitRoutes />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router'
import { storage } from './lib/storage'
import { trackEvent } from './lib/track'
import { ROUTES } from './routes'
import KitRoutes from './features/kit'
import AideRoutes from './features/aide'
import QuestionnaireRoutes from './features/questionnaire'
import AproposPage from './features/apropos'

// Le back-office est chargé à part : le parcours bénéficiaire reste léger sur les vieux téléphones.
const TableauRoutes = lazy(() => import('./features/admin/tableau'))
const EditeurRoutes = lazy(() => import('./features/admin/editeur'))

/** /b/<code> et /q/<code> : retient le partenaire sur le téléphone, compte le scan (sans identifiant), redirige. */
function RememberPartner({ to, event }: { to: string; event: 'qr_kit' | 'qr_survey' }) {
  const { partner } = useParams()
  const [params] = useSearchParams()
  // Lien du rappel agenda (/q/<code>?rappel=1) : ce n'est pas un scan du QR, on ne le compte pas
  const fromReminder = params.has('rappel')
  if (partner && /^[a-z0-9][a-z0-9-]{1,31}$/.test(partner)) storage.set('partner', partner)
  useEffect(() => {
    if (!fromReminder) trackEvent(event, { once: true })
  }, [event, fromReminder])
  return <Navigate to={to} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path={ROUTES.qrKit} element={<RememberPartner to={ROUTES.accueil} event="qr_kit" />} />
          <Route
            path={ROUTES.qrQuestionnaire}
            element={<RememberPartner to={ROUTES.questionnaire} event="qr_survey" />}
          />
          <Route path={ROUTES.apropos} element={<AproposPage />} />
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

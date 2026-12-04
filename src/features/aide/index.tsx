// Lot B — dépannage (/aide) et écogestes (/ecogestes). Ce dossier appartient au lot B (voir AGENTS.md).
// App.tsx monte ce composant sur /aide/* et sur /ecogestes/*.
import { Route, Routes, useLocation } from 'react-router'
import { DepannageAccueil, DepannageEntree } from './Depannage'
import { Ecogestes } from './Ecogestes'

export default function AideRoutes() {
  const { pathname } = useLocation()
  if (pathname.startsWith('/ecogestes')) return <Ecogestes />
  return (
    <Routes>
      <Route index element={<DepannageAccueil />} />
      <Route path=":entryId" element={<DepannageEntree />} />
      <Route path="*" element={<DepannageAccueil />} />
    </Routes>
  )
}

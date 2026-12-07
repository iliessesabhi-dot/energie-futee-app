// Lot A — parcours kit : accueil (langue, logement), mon kit (7 cases), fiches de pose.
// Ce dossier appartient au lot A (voir AGENTS.md).
import { Navigate, Route, Routes } from 'react-router'
import { ROUTES } from '../../routes'
import Accueil from './Accueil'
import Bravo from './Bravo'
import Fiche from './Fiche'
import MonKit from './MonKit'

export default function KitRoutes() {
  return (
    <Routes>
      <Route index element={<Accueil />} />
      <Route path="kit" element={<MonKit />} />
      <Route path="kit/bravo" element={<Bravo />} />
      <Route path="kit/:equipmentId" element={<Fiche />} />
      <Route path="*" element={<Navigate to={ROUTES.accueil} replace />} />
    </Routes>
  )
}

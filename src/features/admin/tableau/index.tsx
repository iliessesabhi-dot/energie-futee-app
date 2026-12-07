// Lot D : tableau de bord du back-office (/admin). Ce dossier appartient au lot D (voir AGENTS.md).
// Connexion par mot de passe, rôles association / partenaire, chiffres agrégés, filtres, export Excel, bilan PDF.
import { useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { Button, Notice } from '../../../ui'
import type { Partner, StaffMember } from '../../../types/domain'
import { ChangePasswordScreen } from '../auth/ChangePasswordScreen'
import { LoginScreen } from './auth/LoginScreen'
import { useAdminSession } from './auth/useAdminSession'
import { AdminShell } from './components/AdminShell'
import { fetchPartners } from './lib/api'
import { Bilan } from './pages/Bilan'
import { Dashboard } from './pages/Dashboard'
import { Remarques } from './pages/Remarques'

function Signed({ staff, onSignOut }: { staff: StaffMember; onSignOut: () => void }) {
  const [partners, setPartners] = useState<Partner[]>([])
  useEffect(() => {
    let alive = true
    fetchPartners()
      .then((p) => alive && setPartners(p))
      .catch(() => undefined) // le nom du partenaire est un confort, pas un blocage
    return () => {
      alive = false
    }
  }, [])
  const partnerName = partners.find((p) => p.id === staff.partner_id)?.name

  return (
    <AdminShell staff={staff} partnerName={partnerName} onSignOut={onSignOut}>
      <Routes>
        <Route index element={<Dashboard staff={staff} partners={partners} />} />
        <Route path="bilan" element={<Bilan staff={staff} partners={partners} />} />
        <Route path="reponses" element={<Remarques staff={staff} partners={partners} />} />
        <Route path="*" element={<Notice title="Page introuvable">Revenez au tableau de bord.</Notice>} />
      </Routes>
    </AdminShell>
  )
}

export default function TableauRoutes() {
  const { state, signOut } = useAdminSession()

  useEffect(() => {
    document.title = 'Back-office · Énergie Futée'
  }, [])

  switch (state.status) {
    case 'loading':
      return (
        <AdminShell>
          <p className="text-gris">Chargement…</p>
        </AdminShell>
      )
    case 'signedOut':
      return (
        <AdminShell>
          <LoginScreen error={state.error} />
        </AdminShell>
      )
    case 'mustChangePassword':
      return (
        <AdminShell>
          <ChangePasswordScreen email={state.email} onSignOut={signOut} />
        </AdminShell>
      )
    case 'noAccess':
      return (
        <AdminShell>
          <div className="mx-auto max-w-md space-y-4">
            <Notice level="alert" title="Ce compte n’a pas d’accès">
              {state.email} n’a pas de compte au back-office. Demandez à l’association de vous créer un compte.
            </Notice>
            <Button variant="secondary" onClick={signOut}>
              Se déconnecter
            </Button>
          </div>
        </AdminShell>
      )
    case 'error':
      return (
        <AdminShell>
          <Notice level="alert" title="Connexion impossible">
            {state.message}
          </Notice>
          <Button variant="secondary" onClick={signOut}>
            Se déconnecter
          </Button>
        </AdminShell>
      )
    case 'ready':
      return <Signed staff={state.staff} onSignOut={signOut} />
  }
}

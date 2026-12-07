// Carte des URL de l'app. Contrat partagé : modifier = demande au lot 0.
// Chaque lot rend ses sous-routes dans son propre dossier (src/features/<lot>/index.tsx).
export const ROUTES = {
  accueil: '/',
  /** QR n°1 collé sur le kit : enregistre le partenaire puis ouvre l'accueil */
  qrKit: '/b/:partner',
  kit: '/kit',
  fiche: '/kit/:equipmentId',
  /** Écran « Bravo » quand les 7 équipements sont posés (lot A) */
  bravo: '/kit/bravo',
  aide: '/aide',
  aideEntree: '/aide/:entryId',
  ecogestes: '/ecogestes',
  /** QR n°2 (suivi à 3 mois) */
  questionnaire: '/q',
  qrQuestionnaire: '/q/:partner',
  /** Page « Qui sommes-nous » (lot F) */
  apropos: '/qui-sommes-nous',
  admin: '/admin',
  adminEditeur: '/admin/questionnaires',
  adminPartenaires: '/admin/partenaires',
  adminReponses: '/admin/reponses',
} as const

export const ficheUrl = (equipmentId: string) => `/kit/${equipmentId}`
export const aideUrl = (entryId: string) => `/aide/${entryId}`

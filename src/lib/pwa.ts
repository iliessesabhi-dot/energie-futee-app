import { registerSW } from 'virtual:pwa-register'

// Mise à jour automatique : dès qu'une nouvelle version est déployée, le nouveau service worker
// prend la main et la page se recharge toute seule (mode autoUpdate de vite-plugin-pwa).
// Sans cet enregistrement, l'ancienne version restait affichée jusqu'au vidage du cache.
const VERIFIER_TOUTES_LES_MS = 60 * 60 * 1000

export function activerMisesAJour() {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const verifier = () => {
        if (navigator.onLine) void registration.update().catch(() => {})
      }
      // L'appli reste souvent ouverte en arrière-plan sur un téléphone : on revérifie au retour
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') verifier()
      })
      setInterval(verifier, VERIFIER_TOUTES_LES_MS)
    },
  })
}

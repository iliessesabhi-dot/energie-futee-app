// Configuration Playwright du lot G.
// Les tests tournent sur la version construite (`vite build` + `vite preview`) : c'est la seule
// qui a le service worker, donc la seule où l'on peut tester le hors connexion.
import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
const CI = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // Téléphone Android courant (le public du pilote), Chromium
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // Construit l'app à la racine du dépôt puis la sert comme en production
    command: `npm --prefix .. run build && npm --prefix .. run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 180_000,
    stdout: 'ignore',
  },
})

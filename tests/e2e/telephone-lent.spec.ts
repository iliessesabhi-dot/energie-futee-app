// Téléphone lent : vieux Android (processeur 4 fois plus lent) sur une 3G faible.
// Le bénéficiaire doit voir l'accueil en moins de 8 secondes à la première visite.
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'

const BUDGET_PREMIERE_VISITE_MS = 8_000
/** Poids maximal du JavaScript téléchargé pour l'accueil (compressé). */
const BUDGET_JS_KO = 250

test('l’accueil s’affiche vite en 3G sur un vieux téléphone', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Simulation réseau et processeur : Chromium seulement')
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 300, // ms aller-retour
    downloadThroughput: (1.6 * 1024 * 1024) / 8, // 1,6 Mbit/s
    uploadThroughput: (750 * 1024) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

  const debut = Date.now()
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: BUDGET_PREMIERE_VISITE_MS * 2 })
  const duree = Date.now() - debut
  test.info().annotations.push({ type: 'durée', description: `${duree} ms` })
  expect(duree, `Accueil affiché en ${duree} ms`).toBeLessThan(BUDGET_PREMIERE_VISITE_MS)
})

test('le JavaScript de l’accueil reste léger', async ({ page }) => {
  let octets = 0
  page.on('response', async (reponse) => {
    if (reponse.request().resourceType() !== 'script') return
    // Taille compressée comme sur Vercel (le serveur de test ne compresse pas)
    octets += gzipSync(await reponse.body()).length
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  const ko = Math.round(octets / 1024)
  test.info().annotations.push({ type: 'JavaScript', description: `${ko} Ko` })
  expect(ko, `JavaScript chargé : ${ko} Ko`).toBeLessThan(BUDGET_JS_KO)
})

test('le back-office n’est pas téléchargé par le bénéficiaire', async ({ page }) => {
  const scripts: string[] = []
  page.on('request', (r) => {
    if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname)
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(scripts.filter((s) => /tableau|editeur|xlsx|admin/i.test(s))).toEqual([])
})

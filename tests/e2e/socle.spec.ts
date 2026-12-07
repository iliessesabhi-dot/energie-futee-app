// Socle : l'app démarre, en français par défaut, sans erreur, et reste dans la largeur du téléphone.
import { expect, test } from './fixtures'
import { sansDefilementHorizontal, surveillerErreurs } from './outils'

test("l'accueil s'ouvre en français, sans erreur", async ({ page }) => {
  const erreurs = surveillerErreurs(page)
  await page.goto('/')
  await expect(page).toHaveTitle(/Énergie Futée/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await sansDefilementHorizontal(page)
  expect(erreurs).toEqual([])
})

test('le manifeste PWA est installable', async ({ request }) => {
  const reponse = await request.get('/manifest.webmanifest')
  expect(reponse.ok()).toBe(true)
  const manifeste = await reponse.json()
  expect(manifeste.name).toBe('Énergie Futée')
  expect(manifeste.display).toBe('standalone')
  expect(manifeste.start_url).toBe('/')
  const tailles = manifeste.icons.map((i: { sizes: string }) => i.sizes)
  expect(tailles).toEqual(expect.arrayContaining(['192x192', '512x512']))
  for (const icone of manifeste.icons as { src: string }[]) {
    expect((await request.get(icone.src)).ok(), icone.src).toBe(true)
  }
})

test('chaque adresse du plan de l’app répond', async ({ page }) => {
  const erreurs = surveillerErreurs(page)
  for (const url of [
    '/',
    '/kit',
    '/kit/coupe-veille',
    '/aide',
    '/ecogestes',
    '/qui-sommes-nous',
    '/kit/bravo',
    '/q',
    '/admin',
  ]) {
    await page.goto(url) // /kit/bravo renvoie vers /kit tant que les 7 équipements ne sont pas posés
    await expect(page.getByRole('heading', { level: 1 }), url).toBeVisible()
  }
  expect(erreurs).toEqual([])
})

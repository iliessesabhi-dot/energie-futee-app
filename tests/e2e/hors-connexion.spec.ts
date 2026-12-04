// Hors connexion : une fois l'app ouverte une fois, les fiches restent lisibles sans réseau
// (cave, compteur, forfait épuisé). Le service worker n'existe que dans la version construite.
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { avecLangue } from './outils'

/** Attend que le service worker contrôle la page (2e chargement si besoin). */
async function installerHorsConnexion(page: Page) {
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
}

test.describe('sans réseau', () => {
  test('l’app se rouvre et chaque écran du bénéficiaire s’affiche', async ({ page, context }) => {
    await installerHorsConnexion(page)
    await context.setOffline(true)

    for (const url of ['/', '/kit', '/kit/coupe-veille', '/aide', '/ecogestes']) {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 }), url).toBeVisible()
    }
  })

  test('les photos des fiches et les polices viennent du cache', async ({ page, context }) => {
    await avecLangue(page, 'ar')
    await installerHorsConnexion(page)
    await context.setOffline(true)
    await page.goto('/kit/robinet')

    const photo = page.getByRole('main').getByRole('img').first()
    await expect(photo).toBeVisible()
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.fonts.check('16px "Noto Sans Arabic"', 'ع'))).toBe(true)
  })

  test('la langue choisie est gardée sans réseau', async ({ page, context }) => {
    await installerHorsConnexion(page)
    await page.getByRole('button', { name: 'Türkçe' }).click()
    await context.setOffline(true)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'tr')
  })
})

// QR codes : /b/<partenaire> (kit) et /q/<partenaire> (questionnaire) retiennent le partenaire sur le téléphone.
import { expect, test } from '@playwright/test'
import { lireStockage } from './outils'

test('le QR du kit retient le partenaire et ouvre l’accueil', async ({ page }) => {
  await page.goto('/b/mulhouse')
  await expect(page).toHaveURL(/\/$/)
  expect(await lireStockage(page, 'partner')).toBe('mulhouse')
})

test('le QR du questionnaire retient le partenaire et ouvre le questionnaire', async ({ page }) => {
  await page.goto('/q/mulhouse')
  await expect(page).toHaveURL(/\/q$/)
  expect(await lireStockage(page, 'partner')).toBe('mulhouse')
})

test('un code partenaire invalide n’est pas retenu', async ({ page }) => {
  for (const code of ['MULHOUSE', '-x', 'a', 'x'.repeat(40), 'mul%20house']) {
    await page.goto(`/b/${code}`)
    await expect(page).toHaveURL(/\/$/)
    expect(await lireStockage(page, 'partner'), code).toBeNull()
  }
})

// Les 7 langues et l'arabe de droite à gauche.
import { expect, test } from '@playwright/test'
import { avecLangue, LANGS, lireStockage, sansDefilementHorizontal, type Lang } from './outils'

const NOMS: Record<(typeof LANGS)[number], string> = {
  fr: 'Français',
  en: 'English',
  ar: 'العربية',
  tr: 'Türkçe',
  sq: 'Shqip',
  de: 'Deutsch',
  ro: 'Română',
}

test('la grille propose les 7 langues, chacune écrite dans sa langue', async ({ page }) => {
  await page.goto('/')
  for (const lang of LANGS) {
    const bouton = page.getByRole('button', { name: NOMS[lang] })
    await expect(bouton).toBeVisible()
    await expect(bouton).toHaveAttribute('lang', lang)
  }
})

for (const lang of LANGS) {
  test(`choisir ${NOMS[lang]} traduit l’écran et reste choisi après rechargement`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: NOMS[lang] }).click()

    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', lang)
    await expect(html).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(page.getByRole('button', { name: NOMS[lang] })).toHaveAttribute('aria-pressed', 'true')
    expect(await lireStockage(page, 'lang')).toBe(lang)

    await page.reload()
    await expect(html).toHaveAttribute('lang', lang)
    await sansDefilementHorizontal(page)
  })
}

/** Langues dont les fichiers sont encore vides : le lot F les traduit. Retirer une langue dès qu'elle est livrée. */
const EN_ATTENTE_DE_TRADUCTION = ['sq', 'de', 'ro']

for (const lang of LANGS.filter((l: Lang) => l !== 'fr')) {
  test(`l’accueil est traduit en ${NOMS[lang]}`, async ({ page }) => {
    test.fixme(EN_ATTENTE_DE_TRADUCTION.includes(lang), 'Traduction attendue du lot F')
    await page.goto('/')
    const titreFr = await page.getByRole('heading', { level: 2 }).first().textContent()
    await page.getByRole('button', { name: NOMS[lang] }).click()
    await expect(page.getByRole('heading', { level: 2 }).first()).not.toHaveText(titreFr!)
  })
}

test.describe('arabe, de droite à gauche', () => {
  test.beforeEach(async ({ page }) => {
    await avecLangue(page, 'ar')
  })

  test('le document passe en RTL et le bandeau est inversé', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    // Le logo est en début de ligne, donc à droite en arabe
    const logo = await page.getByRole('banner').getByRole('img').boundingBox()
    const largeur = page.viewportSize()!.width
    expect(logo!.x + logo!.width / 2).toBeGreaterThan(largeur / 2)
  })

  test('le texte s’aligne à droite et rien ne déborde', async ({ page }) => {
    for (const url of ['/', '/kit', '/aide', '/ecogestes', '/q']) {
      await page.goto(url)
      const alignement = await page.getByRole('heading', { level: 1 }).evaluate((el) => getComputedStyle(el).direction)
      expect(alignement, url).toBe('rtl')
      await sansDefilementHorizontal(page)
    }
  })

  test('la police arabe est chargée', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const chargee = await page.evaluate(() => document.fonts.check('16px "Noto Sans Arabic"', 'ع'))
    expect(chargee).toBe(true)
  })
})

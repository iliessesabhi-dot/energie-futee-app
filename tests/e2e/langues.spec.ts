// Les 7 langues et l'arabe de droite à gauche.
import { expect, test } from './fixtures'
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

test('la liste du bandeau propose les 7 langues, chacune écrite dans sa langue', async ({ page }) => {
  await page.goto('/')
  for (const lang of LANGS) {
    // Le nom est balisé dans sa langue (bonne prononciation au lecteur d'écran)
    await expect(page.locator(`header select option[value="${lang}"]`)).toHaveText(NOMS[lang])
    await expect(page.locator(`header select option[value="${lang}"]`)).toHaveAttribute('lang', lang)
  }
})

test('le sélecteur est dans le bandeau de chaque écran, et le choix suit d’une page à l’autre', async ({ page }) => {
  for (const url of ['/', '/kit', '/aide', '/ecogestes', '/q', '/qui-sommes-nous']) {
    await page.goto(url)
    await expect(page.locator('header select')).toBeVisible()
  }
  await page.goto('/aide')
  await page.locator('header select').selectOption('de')
  await page.goto('/kit')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.locator('header select')).toHaveValue('de')
})

for (const lang of LANGS) {
  test(`choisir ${NOMS[lang]} traduit l’écran et reste choisi après rechargement`, async ({ page }) => {
    await page.goto('/')
    await page.locator('header select').selectOption(lang)

    const html = page.locator('html')
    await expect(html).toHaveAttribute('lang', lang)
    await expect(html).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(page.locator('header select')).toHaveValue(lang)
    expect(await lireStockage(page, 'lang')).toBe(lang)

    await page.reload()
    await expect(html).toHaveAttribute('lang', lang)
    await sansDefilementHorizontal(page)
  })
}

/** Langues dont les fichiers sont encore vides : le lot F les traduit. Retirer une langue dès qu'elle est livrée. */
const EN_ATTENTE_DE_TRADUCTION: string[] = []

for (const lang of LANGS.filter((l: Lang) => l !== 'fr')) {
  test(`l’accueil est traduit en ${NOMS[lang]}`, async ({ page }) => {
    test.fixme(EN_ATTENTE_DE_TRADUCTION.includes(lang), 'Traduction attendue du lot F')
    await page.goto('/')
    const titreFr = await page.getByRole('heading', { level: 2 }).first().textContent()
    await page.locator('header select').selectOption(lang)
    await expect(page.getByRole('heading', { level: 2 }).first()).not.toHaveText(titreFr!)
  })
}

test.describe('arabe, de droite à gauche', () => {
  test.beforeEach(async ({ page }) => {
    await avecLangue(page, 'ar')
  })

  test('le document passe en RTL et l’en-tête est inversé', async ({ page }) => {
    await page.goto('/kit/robinet')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    // Le bouton retour est en début de ligne, donc à droite en arabe, et sa flèche est retournée
    const retour = page.getByRole('banner').getByRole('button')
    const boite = await retour.boundingBox()
    expect(boite!.x + boite!.width / 2).toBeGreaterThan(page.viewportSize()!.width / 2)
    // Tailwind 4 retourne avec la propriété CSS scale (« -1 1 »), les versions précédentes avec transform
    const miroir = await retour.locator('svg').evaluate((el) => {
      const style = getComputedStyle(el)
      return style.scale.startsWith('-1') || style.transform.startsWith('matrix(-1,')
    })
    expect(miroir, 'Flèche retour retournée en arabe').toBe(true)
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

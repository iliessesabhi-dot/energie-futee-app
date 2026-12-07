// Accessibilité : axe (WCAG 2.1 A et AA) sur chaque écran, en français et en arabe,
// plus les règles de la charte que axe ne vérifie pas (cibles tactiles de 48 px, texte de 16 px minimum).
import { expect, test } from './fixtures'
import { avecLangue, kitComplet, verifierAccessibilite } from './outils'

const ECRANS_PUBLICS = ['/', '/kit', '/kit/coupe-veille', '/aide', '/ecogestes', '/qui-sommes-nous', '/kit/bravo', '/q']
const ECRANS_ADMIN = ['/admin', '/admin/questionnaires', '/admin/partenaires']

for (const lang of ['fr', 'ar'] as const) {
  test.describe(`axe en ${lang}`, () => {
    test.beforeEach(async ({ page }) => {
      await avecLangue(page, lang)
    })
    for (const url of ECRANS_PUBLICS) {
      test(`${url} sans violation`, async ({ page }) => {
        if (url === '/kit/bravo') await kitComplet(page) // sinon Bravo renvoie vers Mon kit
        await page.goto(url)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await verifierAccessibilite(page)
      })
    }
  })
}

test.describe('axe sur le back-office', () => {
  for (const url of ECRANS_ADMIN) {
    test(`${url} sans violation`, async ({ page }) => {
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await verifierAccessibilite(page)
    })
  }
})

test.describe('charte', () => {
  for (const url of ECRANS_PUBLICS) {
    test(`${url} : boutons d’au moins 48 px et texte d’au moins 16 px`, async ({ page }) => {
      if (url === '/kit/bravo') await kitComplet(page)
      await page.goto(url)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const petitsBoutons = await page.$$eval('button, [role="button"], input, select, textarea', (els) =>
        els
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.height < 47.5 || r.width < 47.5)
          .map(({ el, r }) => `${el.outerHTML.slice(0, 80)} (${Math.round(r.width)}×${Math.round(r.height)})`),
      )
      expect(petitsBoutons, 'Cibles tactiles sous 48 px').toEqual([])

      // Les mentions (classe text-sm) ont droit à moins de 16 px, pas le reste du texte
      const petitsTextes = await page.$$eval('body *', (els) =>
        els
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
          .filter((el) => !el.closest('.text-sm, .text-xs, [data-mention]'))
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16)
          .map((el) => `${el.tagName} « ${el.textContent!.trim().slice(0, 40)} » (${getComputedStyle(el).fontSize})`),
      )
      expect(petitsTextes, 'Texte courant sous 16 px').toEqual([])
    })
  }
})

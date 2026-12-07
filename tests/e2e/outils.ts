// Outils communs aux tests du lot G.
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

export const LANGS = ['fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro'] as const
export type Lang = (typeof LANGS)[number]

/** Préfixe des clés de stockage (src/lib/storage.ts). */
export const PREFIX = 'ef:'

/** Les 7 équipements, dans l'ordre de l'app. */
export const IDS = ['thermometre', 'sablier', 'coupe-veille', 'ampoule', 'robinet', 'bas-de-porte', 'joint']

/** Pose les 7 équipements directement dans le stockage du téléphone (sans passer par l'écran). */
export async function kitComplet(page: Page) {
  await page.addInitScript(
    ([prefix, ids]) => {
      const progress = Object.fromEntries(ids.map((id) => [id, { installed: true, at: '2026-12-07' }]))
      localStorage.setItem(prefix + 'kitProgress', JSON.stringify(progress))
    },
    [PREFIX, IDS] as const,
  )
}

/** Choisit la langue avant le chargement de la page, comme si le bénéficiaire l'avait déjà choisie. */
export async function avecLangue(page: Page, lang: Lang) {
  await page.addInitScript(
    ([key, value]) => {
      try {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value)
      } catch {
        /* navigation privée */
      }
    },
    [PREFIX + 'lang', lang] as const,
  )
}

/** Lit une clé du stockage de l'app sur le téléphone. */
export function lireStockage(page: Page, key: string) {
  return page.evaluate((k) => localStorage.getItem(k), PREFIX + key)
}

/** Règles axe : WCAG 2.1 niveaux A et AA. */
export const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

/** Lance axe sur la page et échoue en listant chaque violation de façon lisible. */
export async function verifierAccessibilite(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze()
  const lisible = violations.map(
    (v) => `${v.id} (${v.impact}) : ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).join('\n    ')}`,
  )
  expect(lisible, 'Violations axe').toEqual([])
}

/** Aucune barre de défilement horizontale (texte trop long, marge fixe, arabe mal inversé). */
export async function sansDefilementHorizontal(page: Page) {
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(debord, 'La page déborde horizontalement').toBeLessThanOrEqual(0)
}

/** Collecte les erreurs de la console et les exceptions de la page. */
export function surveillerErreurs(page: Page) {
  const erreurs: string[] = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') erreurs.push(m.text())
  })
  return erreurs
}

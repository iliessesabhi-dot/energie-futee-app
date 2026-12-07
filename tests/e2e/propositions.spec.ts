// Nouveaux parcours (propositions marketing 2, 3, 4, 5, 7, 8.2, 10, 11, 12, 17).
// La base Supabase est simulée (voir fixtures.ts) : aucun test n'écrit dans la base de production.
import type { Page } from '@playwright/test'
import { expect, PARTENAIRE_MULHOUSE, QUESTIONNAIRE, test } from './fixtures'
import { lireStockage, PREFIX } from './outils'

const IDS = ['thermometre', 'sablier', 'coupe-veille', 'ampoule', 'robinet', 'bas-de-porte', 'joint']

/** Pose les 7 équipements directement dans le stockage du téléphone (sans passer par l'écran). */
async function kitComplet(page: Page) {
  await page.addInitScript(
    ([prefix, ids]) => {
      const progress = Object.fromEntries(ids.map((id) => [id, { installed: true, at: '2026-12-07' }]))
      localStorage.setItem(prefix + 'kitProgress', JSON.stringify(progress))
    },
    [PREFIX, IDS] as const,
  )
}

/** Corps de log_app_event reçus, dans l'ordre. */
const evenements = (base: { appelsDe: (n: string) => { corps: unknown }[] }) =>
  base.appelsDe('log_app_event').map((a) => a.corps as Record<string, unknown>)

test.describe('chauffage (proposition 5)', () => {
  test('« Chaudière chez moi » reste choisi après rechargement, « Repartir de zéro » l’efface', async ({ page }) => {
    await page.goto('/')
    const chaudiere = page.getByRole('button', { name: 'Chaudière chez moi' })
    await expect(chaudiere).toHaveAttribute('aria-pressed', 'false')
    await chaudiere.click()
    await expect(chaudiere).toHaveAttribute('aria-pressed', 'true')
    expect(await lireStockage(page, 'heating')).toBe('boiler')

    // « Repartir de zéro » n'apparaît qu'à la 2e visite avec un logement choisi
    await page.getByRole('button', { name: /T2 \/ T3/ }).click()
    await page.reload()
    await expect(chaudiere).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('button', { name: 'Repartir de zéro' }).click()
    await page.getByRole('button', { name: 'Oui, tout effacer' }).click()
    await expect(page.getByText("C'est effacé. Vous pouvez recommencer.")).toBeVisible()
    await expect(chaudiere).toHaveAttribute('aria-pressed', 'false')
    expect(await lireStockage(page, 'heating')).toBeNull()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Chaudière chez moi' })).toHaveAttribute('aria-pressed', 'false')
  })
})

test.describe('écran Bravo (proposition 4)', () => {
  test('les 7 cochés ouvrent Bravo ; décocher puis recocher le rouvre ; à 6 sur 7 on revient au kit', async ({
    page,
  }) => {
    await page.goto('/kit')
    const aPoser = page.getByRole('button', { name: /: À poser$/ })
    for (let i = 0; i < 6; i++) await aPoser.first().click()
    await expect(page.getByText('6 posés sur 7')).toBeVisible()
    await expect(page).toHaveURL(/\/kit$/)
    await aPoser.first().click() // le 7e
    await expect(page).toHaveURL(/\/kit\/bravo$/)
    await expect(page.getByRole('heading', { name: 'Bravo !' })).toBeVisible()

    await page.getByRole('banner').getByRole('button').click() // retour au kit
    await expect(page).toHaveURL(/\/kit$/)
    await page
      .getByRole('button', { name: /: Posé$/ })
      .first()
      .click()
    await expect(page.getByText('6 posés sur 7')).toBeVisible()
    await expect(page).toHaveURL(/\/kit$/)
    await aPoser.first().click()
    await expect(page).toHaveURL(/\/kit\/bravo$/)
    await expect(page.getByRole('heading', { name: 'Bravo !' })).toBeVisible()

    // 6 sur 7 : l'adresse /kit/bravo renvoie vers le kit
    await page.goto('/kit')
    await page
      .getByRole('button', { name: /: Posé$/ })
      .first()
      .click()
    await page.goto('/kit/bravo')
    await expect(page).toHaveURL(/\/kit$/)
    await expect(page.getByText('6 posés sur 7')).toBeVisible()
  })

  test('« Posé chez moi » sur la 7e fiche ouvre aussi Bravo', async ({ page }) => {
    await page.addInitScript(
      ([prefix, ids]) => {
        const progress = Object.fromEntries(ids.slice(0, 6).map((id) => [id, { installed: true, at: '2026-12-07' }]))
        if (!localStorage.getItem(prefix + 'kitProgress'))
          localStorage.setItem(prefix + 'kitProgress', JSON.stringify(progress))
      },
      [PREFIX, IDS] as const,
    )
    await page.goto('/kit/joint')
    await page.getByRole('button', { name: 'Posé chez moi' }).click()
    await expect(page).toHaveURL(/\/kit\/bravo$/)
  })
})

test.describe('rappel agenda (proposition 8.2)', () => {
  /** Date à J+90 au format AAAAMMJJ, jour de Paris (le fuseau du téléphone simulé). */
  function jourPlus90() {
    const [a, m, j] = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).split('-').map(Number)
    const d = new Date(Date.UTC(a, m - 1, j + 90))
    return d.toISOString().slice(0, 10).replaceAll('-', '')
  }

  async function lireIcs(page: Page) {
    const lien = page.getByRole('link', { name: 'Ajouter un rappel à mon agenda' })
    await expect(lien).toHaveAttribute('download', 'energie-futee-rappel.ics')
    const href = (await lien.getAttribute('href')) ?? ''
    expect(href).toMatch(/^data:text\/calendar/)
    const ics = decodeURIComponent(href.slice(href.indexOf(',') + 1))
    return ics.replace(/\r\n /g, '') // lignes dépliées
  }

  test('sans partenaire : fichier .ics à J+90, 18 h, vers /questionnaire', async ({ page }) => {
    await kitComplet(page)
    await page.goto('/kit/bravo')
    const ics = await lireIcs(page)
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain(`DTSTART:${jourPlus90()}T180000`)
    expect(ics).toContain('URL:http://localhost:4173/q\r\n')
  })

  test('après /b/mulhouse : le rappel mène à /q/mulhouse', async ({ page }) => {
    await kitComplet(page)
    await page.goto('/b/mulhouse')
    await page.goto('/kit/bravo')
    const ics = await lireIcs(page)
    expect(ics).toContain(`DTSTART:${jourPlus90()}T180000`)
    expect(ics).toContain('URL:http://localhost:4173/q/mulhouse\r\n')
  })
})

test.describe('langue du téléphone (proposition 12)', () => {
  const cas = [
    { locale: 'ar-MA', lang: 'ar', dir: 'rtl' },
    { locale: 'sq-AL', lang: 'sq', dir: 'ltr' },
    { locale: 'ja-JP', lang: 'fr', dir: 'ltr' },
  ]
  for (const { locale, lang, dir } of cas) {
    test.describe(`téléphone en ${locale}`, () => {
      test.use({ locale })
      test(`première visite en « ${lang} »`, async ({ page }) => {
        await page.goto('/')
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        await expect(page.locator('html')).toHaveAttribute('dir', dir)
      })
    })
  }

  test.describe('téléphone en arabe', () => {
    test.use({ locale: 'ar-MA' })
    test('le choix fait dans le sélecteur passe devant la langue du téléphone', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
      await page.getByRole('button', { name: 'Français' }).click()
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    })
  })
})

test.describe('compteurs anonymes (proposition 10)', () => {
  test('ouvrir une fiche envoie fiche_open, cocher « Posé » envoie installed, rien d’autre dans le corps', async ({
    page,
    base,
  }) => {
    await page.goto('/kit/thermometre')
    await expect.poll(() => evenements(base).length).toBeGreaterThanOrEqual(1)
    await page.getByRole('button', { name: 'Posé chez moi' }).click()
    await expect.poll(() => evenements(base).some((e) => e.p_event === 'installed')).toBe(true)

    const corps = evenements(base)
    expect(corps).toContainEqual(
      expect.objectContaining({ p_event: 'fiche_open', p_equipment: 'thermometre', p_lang: 'fr' }),
    )
    expect(corps).toContainEqual(
      expect.objectContaining({ p_event: 'installed', p_equipment: 'thermometre', p_lang: 'fr' }),
    )
    for (const c of corps) {
      expect(Object.keys(c).sort()).toEqual(['p_equipment', 'p_event', 'p_lang', 'p_partner_code'])
      expect(c.p_partner_code).toBeNull()
    }
  })

  test('après /b/mulhouse : qr_kit est envoyé et le code partenaire suit les événements', async ({ page, base }) => {
    await page.goto('/b/mulhouse')
    await expect.poll(() => evenements(base).some((e) => e.p_event === 'qr_kit')).toBe(true)
    await page.goto('/kit/robinet')
    await expect.poll(() => evenements(base).some((e) => e.p_event === 'fiche_open')).toBe(true)
    for (const c of evenements(base)) expect(c.p_partner_code).toBe('mulhouse')
    expect(evenements(base).find((e) => e.p_event === 'fiche_open')).toMatchObject({ p_equipment: 'robinet' })
  })
})

test.describe('contact du partenaire (proposition 7)', () => {
  test('dépannage « pas réglé » après /b/mulhouse : nom, appel, horaires et lieu', async ({ page }) => {
    await page.goto('/b/mulhouse')
    await page.goto('/aide')
    await page.getByRole('main').getByRole('link', { name: 'Robinet' }).click()
    await page.getByRole('button', { name: "Mon problème n'est pas réglé" }).click()

    const bloc = page.locator('section[aria-live="polite"]')
    await expect(bloc.getByText('CCAS de Mulhouse')).toBeVisible()
    await expect(bloc.getByRole('link', { name: /Appeler/ })).toHaveAttribute('href', 'tel:0389000000')
    await expect(bloc.getByText(PARTENAIRE_MULHOUSE.hours.fr)).toBeVisible()
    await expect(bloc.getByText(PARTENAIRE_MULHOUSE.place)).toBeVisible()
  })

  test('sans partenaire : message simple, aucun contact, aucun « CCAS »', async ({ page }) => {
    await page.goto('/aide/robinet')
    await page.getByRole('button', { name: "Mon problème n'est pas réglé" }).click()
    const bloc = page.locator('section[aria-live="polite"]')
    await expect(bloc.getByText('Gardez votre kit. Votre travailleur social peut vous aider.')).toBeVisible()
    await expect(bloc.getByTestId('partner-contact')).toHaveCount(0)
    await expect(bloc.getByText(/CCAS/)).toHaveCount(0)
  })

  test('le contact reste visible hors connexion (copie gardée sur le téléphone)', async ({ page, context }) => {
    await page.goto('/b/mulhouse')
    await expect.poll(() => lireStockage(page, 'partnerInfo')).not.toBeNull()
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await context.setOffline(true)
    await page.goto('/aide/robinet')
    await page.getByRole('button', { name: "Mon problème n'est pas réglé" }).click()
    await expect(page.getByTestId('partner-contact')).toContainText('CCAS de Mulhouse')
  })
})

test.describe('consignes des fiches (propositions 5 et 7)', () => {
  test('thermomètre après /b/mulhouse : consigne « Moins de 18 °C » et contact du partenaire', async ({ page }) => {
    await page.goto('/b/mulhouse')
    await page.goto('/kit/thermometre')
    await expect(page.getByText(/Moins de 18 °C/)).toBeVisible()
    const contact = page.getByTestId('partner-contact')
    await expect(contact).toContainText('CCAS de Mulhouse')
    await expect(contact.getByRole('link', { name: /Appeler/ })).toHaveAttribute('href', 'tel:0389000000')
  })

  test('thermomètre sans partenaire : la consigne, sans contact', async ({ page }) => {
    await page.goto('/kit/thermometre')
    await expect(page.getByText(/Moins de 18 °C/)).toBeVisible()
    await expect(page.getByTestId('partner-contact')).toHaveCount(0)
  })

  test('bloc de prises : deux encadrés de sécurité, la consigne box avant les étapes', async ({ page }) => {
    await page.goto('/kit/coupe-veille')
    await expect(page.getByRole('alert')).toHaveCount(2)
    const box = page.getByText(/Ne branchez pas la box sur le bloc/)
    await expect(box).toBeVisible()
    const yBox = (await box.boundingBox())!.y
    const yEtapes = (await page.locator('ol').boundingBox())!.y
    expect(yBox, 'la consigne box doit venir avant la liste des étapes').toBeLessThan(yEtapes)
  })
})

test.describe('questionnaire : chauffage, compteurs et partenaire', () => {
  test('chauffage de l’immeuble, survey_open puis survey_sent, merci avec le partenaire', async ({ page, base }) => {
    await page.goto('/')
    await page.getByRole('button', { name: "Chauffage de l'immeuble" }).click()
    await page.goto('/q/mulhouse')

    await expect(page.getByText('Question 1 sur 4')).toBeVisible()
    await page.getByRole('radio', { name: 'Tout' }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await page.getByRole('radio', { name: 'Pareil' }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await page.getByRole('button', { name: 'Passer' }).click()
    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click()

    await expect(page.getByRole('heading', { name: 'Merci !' })).toBeVisible()
    await expect(page.getByText('Résultats anonymes partagés avec : CCAS de Mulhouse')).toBeVisible()

    const [envoi] = base.appelsDe('submit_response')
    expect(envoi.corps).toMatchObject({
      p_questionnaire_id: QUESTIONNAIRE.id,
      p_partner_code: 'mulhouse',
      p_heating: 'collective',
    })

    const noms = evenements(base).map((e) => e.p_event)
    expect(noms).toContain('survey_open')
    expect(noms).toContain('survey_sent')
    expect(noms.indexOf('survey_open')).toBeLessThan(noms.indexOf('survey_sent'))
    expect(noms.filter((n) => n === 'survey_open')).toHaveLength(1)
    expect(noms.filter((n) => n === 'survey_sent')).toHaveLength(1)
  })
})

test.describe('« Écouter » (proposition 12)', () => {
  /** Remplace speechSynthesis : une liste de voix au choix, et le texte lu est gardé dans window.__lu. */
  async function fausseSynthese(page: Page, voix: { lang: string }[]) {
    await page.addInitScript((voices) => {
      const w = window as unknown as Record<string, unknown>
      w.__lu = null
      class Enonce {
        voice: unknown = null
        lang = ''
        onend: (() => void) | null = null
        onerror: (() => void) | null = null
        constructor(public text: string) {}
      }
      w.SpeechSynthesisUtterance = Enonce
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          getVoices: () =>
            voices.map((v) => ({ ...v, name: `Voix ${v.lang}`, voiceURI: v.lang, localService: true, default: false })),
          speak: (u: { text: string }) => {
            w.__lu = u.text
          },
          cancel: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
        },
      })
    }, voix)
  }

  test('avec une voix française, « Écouter » lit le titre de la fiche en premier', async ({ page }) => {
    await fausseSynthese(page, [{ lang: 'fr-FR' }])
    await page.goto('/kit/thermometre')
    await page.getByRole('button', { name: 'Écouter' }).click()
    await expect(page.getByRole('button', { name: 'Arrêter' })).toHaveAttribute('aria-pressed', 'true')
    const lu = await page.evaluate(() => (window as unknown as { __lu: string | null }).__lu)
    expect(lu).not.toBeNull()
    expect(lu!.startsWith('Thermomètre intérieur.')).toBe(true)
  })

  test('sans voix pour la langue, le bouton « Écouter » n’existe pas', async ({ page }) => {
    await fausseSynthese(page, [])
    await page.goto('/kit/thermometre')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Écouter' })).toHaveCount(0)
  })
})

test.describe('« Qui sommes-nous ? » (proposition 17)', () => {
  test('le lien de l’accueil ouvre la page, sans partenaire', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Qui sommes-nous ?' }).click()
    await expect(page).toHaveURL(/\/qui-sommes-nous$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Qui sommes-nous ?' })).toBeVisible()
    await expect(page.getByText('Une structure partenaire : CCAS, bailleur ou association.')).toBeVisible()
    await expect(page.getByTestId('partner-contact')).toHaveCount(0)
  })

  test('après /b/mulhouse, la page nomme le CCAS de Mulhouse et montre son contact', async ({ page }) => {
    await page.goto('/b/mulhouse')
    await page.getByRole('link', { name: 'Qui sommes-nous ?' }).click()
    await expect(page).toHaveURL(/\/qui-sommes-nous$/)
    await expect(page.getByRole('heading', { name: 'Qui vous a remis le kit ?' })).toBeVisible()
    const contact = page.getByTestId('partner-contact')
    await expect(contact).toContainText('CCAS de Mulhouse')
    await expect(contact.getByRole('link', { name: /Appeler/ })).toHaveAttribute('href', 'tel:0389000000')
    await expect(contact).toContainText(PARTENAIRE_MULHOUSE.hours.fr)
    await expect(contact).toContainText(PARTENAIRE_MULHOUSE.place)
  })
})

test('l’onglet du bas s’appelle « Astuces » et ouvre l’écran des astuces', async ({ page }) => {
  await page.goto('/kit')
  await page.getByRole('navigation', { name: 'Menu principal' }).getByRole('link', { name: 'Astuces' }).click()
  await expect(page).toHaveURL(/\/ecogestes$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Astuces' })).toBeVisible()
})

test('l’ordre des fiches suit le contenu : thermomètre, sablier, bloc de prises, ampoule, robinet, bas de porte, joint', async ({
  page,
}) => {
  await page.goto('/kit/thermometre')
  const titres = ['Thermomètre intérieur', 'Sablier de douche', 'Bloc 4 prises coupe-veille', 'Ampoule LED filament']
  for (let i = 0; i < titres.length; i++) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(titres[i])
    await page.getByRole('button', { name: 'Équipement suivant' }).click()
  }
  await expect(page).toHaveURL(/\/kit\/robinet$/)
  await page.getByRole('button', { name: 'Équipement suivant' }).click()
  await expect(page).toHaveURL(/\/kit\/bas-de-porte$/)
  await page.getByRole('button', { name: 'Équipement suivant' }).click()
  await expect(page).toHaveURL(/\/kit\/joint$/)
})

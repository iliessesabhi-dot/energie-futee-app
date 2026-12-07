// Parcours complets du bénéficiaire et du back-office.
// La base Supabase est simulée (voir fixtures.ts) : aucun test n'écrit dans la base de production.
import type { Page } from '@playwright/test'
import { avecLangue, lireStockage, PREFIX } from './outils'
import { expect, QUESTIONNAIRE, test } from './fixtures'

test.describe('kit (lot A)', () => {
  test('QR du kit → langue → logement → mon kit → fiche → « Posé chez moi »', async ({ page }) => {
    await page.goto('/b/mulhouse')
    await expect(page).toHaveURL(/\/$/)

    await page.getByRole('button', { name: 'English' }).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.getByRole('button', { name: 'Français' }).click()

    await page.getByRole('button', { name: /T2 \/ T3/ }).click()
    expect(await lireStockage(page, 'housing')).toBe('t2_t3')
    await page.getByRole('button', { name: 'Commencer' }).click()

    await expect(page).toHaveURL(/\/kit$/)
    await expect(page.getByText('0 posés sur 7')).toBeVisible()
    await page
      .getByRole('link', { name: /Robinet|robinet/ })
      .first()
      .click()

    await expect(page).toHaveURL(/\/kit\/robinet$/)
    await expect(page.getByRole('listitem')).toHaveCount(3) // 3 étapes FALC
    await page.getByRole('button', { name: 'Posé chez moi' }).click()
    await expect(page.getByRole('button', { name: 'Posé chez moi' })).toHaveAttribute('aria-pressed', 'true')

    await page.getByRole('banner').getByRole('button').click() // retour
    await expect(page).toHaveURL(/\/kit$/)
    await expect(page.getByText('1 posés sur 7')).toBeVisible()
    await expect(page.getByTestId('savings-amount')).toBeVisible()
  })

  test('la progression reste après rechargement et se décoche', async ({ page }) => {
    await page.goto('/kit')
    const boutons = page.getByRole('button', { name: /: À poser$/ })
    await boutons.first().click()
    await boutons.first().click()
    await expect(page.getByText('2 posés sur 7')).toBeVisible()

    await page.reload()
    await expect(page.getByText('2 posés sur 7')).toBeVisible()
    await page
      .getByRole('button', { name: /: Posé$/ })
      .first()
      .click()
    await expect(page.getByText('1 posés sur 7')).toBeVisible()
    expect(await lireStockage(page, 'kitProgress')).not.toBeNull()
  })

  test('chiffres fictifs : la mention « Exemple » est affichée', async ({ page }) => {
    await page.goto('/kit')
    await expect(page.getByText(/^exemple$/i).first()).toBeVisible()
  })

  test('les 7 fiches s’enchaînent avec « Équipement suivant »', async ({ page }) => {
    await page.goto('/kit')
    await page.getByRole('main').getByRole('link').first().click()
    for (let i = 1; i <= 7; i++) {
      await expect(page.getByRole('banner')).toContainText(`${i} / 7`)
      await expect(page.getByRole('heading', { level: 1 })).not.toBeEmpty()
      if (i < 7) await page.getByRole('button', { name: 'Équipement suivant' }).click()
    }
    await page.getByRole('button', { name: 'Revenir à mon kit' }).click()
    await expect(page).toHaveURL(/\/kit$/)
  })

  test('une fiche inconnue renvoie à mon kit', async ({ page }) => {
    await page.goto('/kit/radiateur')
    await expect(page).toHaveURL(/\/kit$/)
  })
})

test.describe('aide et écogestes (lot B)', () => {
  test('dépannage robinet : boutons jusqu’à une réponse, chaque étape comptée', async ({ page, base }) => {
    await page.goto('/b/mulhouse')
    await page.goto('/aide')
    await page.getByRole('main').getByRole('link', { name: 'Robinet' }).click()
    await expect(page).toHaveURL(/\/aide\/robinet$/)

    // On descend dans l'arbre jusqu'à une réponse (au plus 5 questions).
    // React Router change l'URL avant d'afficher l'étape suivante : on attend que l'ancienne
    // question ait disparu avant de recompter, sinon on clique sur un lien en train de disparaître.
    const reponse = page.locator('section[aria-live="polite"]')
    const question = page.locator('#faq-question')
    for (let i = 0; i < 5; i++) {
      await expect(reponse.or(question)).toBeVisible()
      if (await reponse.isVisible()) break
      const texte = await question.innerText()
      await page.locator('section[aria-labelledby="faq-question"] a').first().click()
      await expect(reponse.or(question.filter({ hasNotText: texte }))).toBeVisible()
    }
    await expect(page.locator('section[aria-live="polite"]')).toBeVisible()

    await expect.poll(() => base.appelsDe('log_faq_view').length).toBeGreaterThanOrEqual(2)
    for (const appel of base.appelsDe('log_faq_view')) {
      // Seulement l'id du nœud, la langue et le partenaire : rien sur la personne
      expect(Object.keys(appel.corps as object).sort()).toEqual(['p_lang', 'p_node_id', 'p_partner_code'])
      expect(appel.corps).toMatchObject({ p_lang: 'fr', p_partner_code: 'mulhouse' })
    }
  })

  test('« Mon problème n’est pas réglé » montre l’écran à présenter, puis oriente vers les aides', async ({ page }) => {
    await page.goto('/aide/robinet')
    await page.getByRole('button', { name: "Mon problème n'est pas réglé" }).click()
    await expect(page.getByText('Montrez cet écran à votre conseiller')).toBeVisible()
    await expect(page.getByText('Qui peut vous aider ?')).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'Voir les aides' }).click()
    await expect(page).toHaveURL(/\/ecogestes#aides$/)
  })

  test('le bouton retour du téléphone remonte d’une étape', async ({ page }) => {
    await page.goto('/aide/robinet')
    const question = await page.locator('#faq-question').textContent()
    await page.locator('section[aria-labelledby="faq-question"] a').first().click()
    await expect(page).toHaveURL(/\?n=/)
    await page.goBack()
    await expect(page.locator('#faq-question')).toHaveText(question!)
  })

  test('sans réseau, le dépannage marche et rien n’est envoyé', async ({ page, context, base }) => {
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await context.setOffline(true)
    await page.goto('/aide/robinet')
    await page.locator('section[aria-labelledby="faq-question"] a').first().click()
    await expect(page).toHaveURL(/\?n=/)
    expect(base.appelsDe('log_faq_view')).toEqual([])
  })

  test('écogestes : étiquette énergie, postes énergivores et aides', async ({ page }) => {
    await page.goto('/ecogestes')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('#aides')).toBeAttached()
    await sansErreurDeContenu(page)
  })
})

test.describe('questionnaire (lot C)', () => {
  test('une question par écran jusqu’à l’envoi, puis remerciement', async ({ page, base }) => {
    await page.goto('/q/mulhouse')
    await page.evaluate((p) => localStorage.setItem(p + 'housing', 't1'), PREFIX)
    await page.reload()

    await expect(page.getByText('Question 1 sur 4')).toBeVisible()
    const suivant = page.getByRole('button', { name: 'Suivant' })
    await expect(suivant).toBeDisabled() // question obligatoire
    await page.getByRole('radio', { name: 'Une partie' }).click()
    await suivant.click()

    await expect(page.getByText('Question 2 sur 4')).toBeVisible()
    await page.getByRole('radio', { name: 'Oui' }).click()
    await suivant.click()

    await expect(page.getByText('Question 3 sur 4')).toBeVisible()
    await page.getByRole('button', { name: 'Passer' }).click() // facultative

    await expect(page.getByText('Question 4 sur 4')).toBeVisible()
    await page.getByRole('textbox').fill('  Très pratique  ')
    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click()

    await expect(page.getByRole('heading', { name: 'Merci !' })).toBeVisible()
    const [envoi] = base.appelsDe('submit_response')
    expect(envoi.corps).toEqual({
      p_questionnaire_id: QUESTIONNAIRE.id,
      p_partner_code: 'mulhouse',
      p_lang: 'fr',
      p_housing: 't1',
      p_heating: null, // chauffage non choisi à l'accueil
      p_answers: [
        { question_id: 'q-installe', value: 'partie' },
        { question_id: 'q-facture', value: 'good' },
        { question_id: 'q-remarque', value: 'Très pratique' },
      ],
    })
  })

  test('un téléphone ne répond qu’une fois au même questionnaire', async ({ page }) => {
    await page.goto('/q')
    await page.evaluate(
      ([p, id]) => localStorage.setItem(p + 'surveysSent', JSON.stringify([id])),
      [PREFIX, QUESTIONNAIRE.id],
    )
    await page.reload()
    await expect(page.getByText('Vous avez déjà répondu sur ce téléphone. Merci !')).toBeVisible()
  })

  test('envoi raté : message clair, les réponses restent, on peut renvoyer', async ({ page, base }) => {
    let echec = true
    base.reponse('submit_response', () =>
      echec ? { status: 500, body: { message: 'boom' } } : { body: '33333333-3333-4333-8333-333333333333' },
    )
    await page.goto('/q')
    await page.getByRole('radio', { name: 'Tout' }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await page.getByRole('radio', { name: 'Pareil' }).click()
    await page.getByRole('button', { name: 'Suivant' }).click()
    await page.getByRole('button', { name: 'Passer' }).click()
    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click()

    await expect(page.getByText("L'envoi n'a pas marché.", { exact: false })).toBeVisible()
    echec = false
    await page.getByRole('button', { name: 'Envoyer mes réponses' }).click()
    await expect(page.getByRole('heading', { name: 'Merci !' })).toBeVisible()
  })

  test('questionnaire fermé ou absent : message, pas de question', async ({ page, base }) => {
    base.reponse('get_published_questionnaire', () => ({ body: null }))
    await page.goto('/q')
    await expect(page.getByText("Le questionnaire n'est pas ouvert en ce moment.")).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
  })

  test('les questions s’affichent en arabe, avec repli sur le français', async ({ page }) => {
    await avecLangue(page, 'ar')
    await page.goto('/q')
    await expect(page.getByRole('heading', { name: 'هل ركّبت العدة؟' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Tout' })).toBeVisible() // option non traduite
  })
})

test.describe('back-office (lots D et E)', () => {
  test('sans connexion, le back-office demande l’e-mail et ne montre aucun chiffre', async ({ page, base }) => {
    for (const url of ['/admin', '/admin/reponses', '/admin/bilan']) {
      await page.goto(url)
      await expect(page.getByLabel('Adresse e-mail'), url).toBeVisible()
    }
    for (const url of ['/admin/questionnaires', '/admin/partenaires', '/admin/partenaires/comptes']) {
      await page.goto(url)
      await expect(page.getByRole('heading', { name: 'Accès réservé' }), url).toBeVisible()
      await expect(page.getByRole('link', { name: /page de connexion/ })).toBeVisible()
    }
    expect(base.appelsDe('partner_stats')).toEqual([])
  })

  test('connexion par mot de passe : un mauvais mot de passe est expliqué', async ({ page, base }) => {
    await page.goto('/admin')
    await page.getByLabel('Adresse e-mail').fill('Test@Exemple.org')
    await page.getByLabel('Mot de passe').fill('mauvais-mot-de-passe')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByText('Adresse e-mail ou mot de passe incorrect.')).toBeVisible()
    expect(base.appels.some((a) => a.nom.startsWith('/auth/v1/token'))).toBe(true)
    expect(base.appels.some((a) => a.nom.startsWith('/auth/v1/otp'))).toBe(false)
  })

  test('le bénéficiaire ne télécharge pas le code du back-office', async ({ page }) => {
    const scripts: string[] = []
    page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url()))
    await page.goto('/kit')
    await page.goto('/aide')
    expect(scripts.filter((s) => /tableau|editeur|xlsx|jspdf/i.test(s))).toEqual([])
  })

  // Comptes connectés : en attente du SMTP Brevo et d'un compte de test
  test.fixme('partenaire : chiffres de sa structure seulement, rien sous 5 réponses', async () => {})
  test.fixme('association : export Excel téléchargé', async () => {})
  test.fixme('éditeur : modifier, ajouter, désactiver une question, puis publier', async () => {})
})

async function sansErreurDeContenu(page: Page) {
  await expect(page.getByText('À rédiger (lot F)')).toHaveCount(0)
}

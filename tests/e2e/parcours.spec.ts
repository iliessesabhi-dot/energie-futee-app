// Parcours complets du bénéficiaire et du back-office.
// La base Supabase est simulée (voir fixtures.ts) : aucun test n'écrit dans la base de production.
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { connecter, ID_MULHOUSE, QUESTIONS_V3 } from './connecte'
import { avecLangue, lireStockage, PREFIX } from './outils'
import { expect, QUESTIONNAIRE, test } from './fixtures'

test.describe('kit (lot A)', () => {
  test('QR du kit → langue → logement → mon kit → fiche → « Posé chez moi »', async ({ page }) => {
    await page.goto('/b/mulhouse')
    await expect(page).toHaveURL(/\/$/)

    await page.locator('header select').selectOption('en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await page.locator('header select').selectOption('fr')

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

  test('écogestes : « Je le fais » donne un badge « Geste adopté », gardé après rechargement', async ({ page }) => {
    await page.goto('/ecogestes')
    const cases = page.getByRole('button', { name: /Je le fais/ })
    await expect(page.getByText('Geste adopté')).toHaveCount(0)
    await cases.first().click()
    await expect(page.getByText('Geste adopté')).toHaveCount(1)
    await page.reload()
    await expect(cases.first()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Geste adopté')).toHaveCount(1)
    await cases.first().click()
    await expect(page.getByText('Geste adopté')).toHaveCount(0)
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

  test('partenaire : chiffres de sa structure seulement, rien sous 5 réponses', async ({ page, base }) => {
    await connecter(page, base, { role: 'partner', partner_id: ID_MULHOUSE })
    let total = 3
    base.reponse('partner_stats', () => ({
      body:
        total >= 5
          ? { total, below_threshold: false, threshold: 5, by_housing: { t2_t3: total }, questions: [] }
          : { total: 0, below_threshold: true, threshold: 5 },
    }))
    await page.goto('/admin')
    await expect(page.getByRole('heading', { name: 'Tableau de bord' })).toBeVisible()
    await expect(page.getByText('CCAS de Mulhouse').first()).toBeVisible()
    // Sous le seuil : aucun chiffre, aucun bilan
    await expect(page.getByRole('link', { name: 'Bilan PDF' })).toHaveCount(0)
    // Un compte partenaire n'a ni export Excel ni remarques libres
    await expect(page.getByRole('button', { name: 'Export Excel' })).toHaveCount(0)
    // Les chiffres sont demandés pour sa structure, quel que soit le filtre de l'URL
    total = 7
    await page.goto('/admin?partenaire=autre')
    await expect(page.getByRole('link', { name: 'Bilan PDF' })).toBeVisible()
    const appels = base.appelsDe('partner_stats').map((a) => (a.corps as { p_partner_id: string }).p_partner_id)
    expect(appels.every((id) => id === ID_MULHOUSE)).toBe(true)
    // Aucune lecture de réponses détaillées
    expect(base.ecritures).toEqual([])
  })

  test('association : export Excel téléchargé, avec les 16 colonnes du cahier des charges', async ({ page, base }) => {
    await connecter(page, base, { role: 'association', partner_id: null })
    base.reponse('partner_stats', () => ({
      body: { total: 6, below_threshold: false, threshold: 5, by_housing: { t2_t3: 6 }, questions: [] },
    }))
    base.table('questions', () => ({ body: QUESTIONS_V3 }))
    base.table('questionnaires', () => ({ body: [{ id: 'qn1', title: 'Bilan à 3 mois' }] }))
    base.table('responses', () => ({
      body: [
        {
          id: 'r1',
          questionnaire_id: 'qn1',
          partner_id: ID_MULHOUSE,
          lang: 'fr',
          housing: 't2_t3',
          heating: 'electric',
          submitted_on: '2026-12-10',
        },
      ],
    }))
    base.table('answers', () => ({
      body: [
        { response_id: 'r1', question_id: QUESTIONS_V3[0].id, value: ['ampoule', 'joint'] },
        { response_id: 'r1', question_id: QUESTIONS_V3[1].id, value: 'oui' },
      ],
    }))
    await page.goto('/admin')
    const bouton = page.getByRole('button', { name: 'Export Excel' })
    await expect(bouton).toBeEnabled()
    const [telechargement] = await Promise.all([page.waitForEvent('download'), bouton.click()])
    expect(telechargement.suggestedFilename()).toMatch(/^energie-futee-reponses-\d{4}-\d{2}-\d{2}\.xlsx$/)
    const chemin = await telechargement.path()
    const contenu = readFileSync(chemin).toString('utf8')
    // Le classeur est un zip « stocké » : les noms de feuilles et de colonnes se lisent tels quels
    expect(contenu).toContain('Bilan 16 colonnes')
    for (const colonne of ['Timestamp', 'ID_Structure', 'Taux_Pose', 'Score_NPS', 'Commentaire_Libre']) {
      expect(contenu, colonne).toContain(colonne)
    }
    expect(contenu).toContain('2/7')
    expect(contenu).toContain('Ampoule LED ; Joint')
  })

  test('éditeur : modifier, ajouter, désactiver une question, puis publier', async ({ page, base }) => {
    await connecter(page, base, { role: 'association', partner_id: null })
    const questionnaire = {
      id: 'qn1',
      partner_id: null,
      title: 'Bilan à 3 mois',
      status: 'draft',
      opens_on: null,
      closes_on: null,
      updated_at: '2026-12-08T10:00:00Z',
    }
    base.table('questionnaires', () => ({ body: [questionnaire] }))
    base.table('questions', () => ({
      body: [
        {
          ...QUESTIONS_V3[1],
          questionnaire_id: 'qn1',
          help: null,
          required: true,
          max_length: 280,
          replaces_question_id: null,
          created_at: '2026-12-08T10:00:00Z',
        },
      ],
    }))
    await page.goto('/admin/questionnaires/qn1')
    await expect(page.getByRole('heading', { name: 'Bilan à 3 mois' }).first()).toBeVisible()

    // Modifier
    await page.getByRole('button', { name: 'Modifier', exact: true }).click()
    await page.getByLabel('Question (français, obligatoire)').fill('Conseilleriez-vous ce kit à un voisin ?')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page.getByText('Enregistré', { exact: false }).or(page.getByRole('status')).first()).toBeVisible()
    const modif = base.ecritures.find((e) => e.table === 'questions' && e.methode === 'PATCH')
    expect((modif?.corps as { label: { fr: string } }).label.fr).toBe('Conseilleriez-vous ce kit à un voisin ?')

    // Ajouter
    await page.getByRole('button', { name: '+ Ajouter une question' }).click()
    await page.getByLabel('Question (français, obligatoire)').fill('Une idée pour le kit ?')
    await page.getByLabel('Type de question').selectOption('text')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect.poll(() => base.ecritures.some((e) => e.table === 'questions' && e.methode === 'POST')).toBe(true)
    const ajout = base.ecritures.find((e) => e.table === 'questions' && e.methode === 'POST')
    expect((ajout?.corps as { type: string }).type).toBe('text')

    // Désactiver
    await page.getByRole('button', { name: 'Désactiver' }).click()
    await expect
      .poll(() =>
        base.ecritures.some((e) => e.methode === 'PATCH' && (e.corps as { active?: boolean }).active === false),
      )
      .toBe(true)

    // Publier
    await page.getByRole('button', { name: 'Publier' }).click()
    await expect
      .poll(() =>
        base.ecritures.some(
          (e) => e.table === 'questionnaires' && (e.corps as { status?: string }).status === 'published',
        ),
      )
      .toBe(true)
  })
})

async function sansErreurDeContenu(page: Page) {
  await expect(page.getByText('À rédiger (lot F)')).toHaveCount(0)
}

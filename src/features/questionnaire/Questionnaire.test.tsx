import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../lib/i18n'
import { storage } from '../../lib/storage'
import type { PublicQuestionnaire } from '../../types/domain'
import type { PartnerPublic } from '../../types/domain'
import { usePartnerPublic } from '../../lib/partner'
import { trackEvent } from '../../lib/track'
import * as api from './api'
import QuestionnaireRoutes from './index'

vi.mock('./api', () => ({ fetchQuestionnaire: vi.fn(), sendResponse: vi.fn() }))
vi.mock('../../lib/track', () => ({ trackEvent: vi.fn() }))
vi.mock('../../lib/partner', async (orig) => ({
  ...(await orig<typeof import('../../lib/partner')>()),
  usePartnerPublic: vi.fn(() => null),
}))
const trackMock = vi.mocked(trackEvent)
const partnerMock = vi.mocked(usePartnerPublic)
const MULHOUSE: PartnerPublic = { name: 'CCAS de Mulhouse', phone: null, hours: null, place: null }
const fetchMock = vi.mocked(api.fetchQuestionnaire)
const sendMock = vi.mocked(api.sendResponse)

const QUESTIONNAIRE: PublicQuestionnaire = {
  id: 'qn1',
  title: 'Bilan à 3 mois',
  partner_id: null,
  questions: [
    {
      id: 'q1',
      position: 1,
      type: 'multiple',
      label: { fr: 'Quels équipements utilisez-vous ?', en: 'Which items do you use?' },
      options: [
        { value: 'ampoule', label: { fr: 'Ampoule LED' } },
        { value: 'robinet', label: { fr: 'Kit robinet' } },
      ],
      required: true,
      max_length: 280,
    },
    {
      id: 'q2',
      position: 2,
      type: 'faces3',
      label: { fr: 'Plus de confort cet hiver ?' },
      options: [],
      required: true,
      max_length: 280,
    },
    {
      id: 'q3',
      position: 3,
      type: 'text',
      label: { fr: 'Une remarque ?' },
      options: [],
      required: false,
      max_length: 280,
    },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/q']}>
      <QuestionnaireRoutes />
    </MemoryRouter>,
  )
const next = () => screen.getByRole('button', { name: /Suivant|Passer|Envoyer/ })

beforeEach(async () => {
  localStorage.clear()
  fetchMock.mockReset()
  sendMock.mockReset()
  trackMock.mockReset()
  partnerMock.mockReturnValue(null)
  await i18n.changeLanguage('fr')
})
afterEach(cleanup)

describe('questionnaire public', () => {
  it('une question par écran, puis envoi anonyme et merci', async () => {
    storage.set('partner', 'mulhouse')
    storage.set('housing', 't1')
    fetchMock.mockResolvedValue(QUESTIONNAIRE)
    sendMock.mockResolvedValue('r1')
    renderPage()

    await screen.findByText('Quels équipements utilisez-vous ?')
    expect(screen.queryByText('Plus de confort cet hiver ?')).toBeNull()
    expect(next().hasAttribute('disabled')).toBe(true)

    fireEvent.click(screen.getByRole('checkbox', { name: 'Kit robinet' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Ampoule LED' }))
    fireEvent.click(next())

    screen.getByText('Plus de confort cet hiver ?')
    fireEvent.click(screen.getByRole('radio', { name: /Oui/ }))
    fireEvent.click(next())

    screen.getByText('Une remarque ?')
    expect(next().textContent).toBe('Envoyer mes réponses')
    fireEvent.click(next())

    await screen.findByText('Merci !')
    expect(sendMock).toHaveBeenCalledWith({
      questionnaireId: 'qn1',
      partnerCode: 'mulhouse',
      lang: 'fr',
      housing: 't1',
      heating: null,
      answers: [
        { question_id: 'q1', value: ['ampoule', 'robinet'] },
        { question_id: 'q2', value: 'good' },
      ],
    })
    expect(storage.getJson('surveysSent', [])).toEqual(['qn1'])
  })

  it('une seule réponse par téléphone', async () => {
    storage.setJson('surveysSent', ['qn1'])
    fetchMock.mockResolvedValue(QUESTIONNAIRE)
    renderPage()
    await screen.findByText('Vous avez déjà répondu sur ce téléphone. Merci !')
  })

  it('traduction manquante : la question reste en français', async () => {
    await i18n.changeLanguage('tr')
    fetchMock.mockResolvedValue(QUESTIONNAIRE)
    renderPage()
    await screen.findByText('Quels équipements utilisez-vous ?')
    screen.getByRole('checkbox', { name: 'Ampoule LED' })
  })

  it('traduction présente : la question est traduite', async () => {
    await i18n.changeLanguage('en')
    fetchMock.mockResolvedValue(QUESTIONNAIRE)
    renderPage()
    await screen.findByText('Which items do you use?')
  })

  it('aucun questionnaire publié', async () => {
    fetchMock.mockResolvedValue(null)
    renderPage()
    await screen.findByText("Le questionnaire n'est pas ouvert en ce moment.")
  })

  it('pas de connexion au chargement : bouton Réessayer', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(QUESTIONNAIRE)
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Réessayer' }))
    await screen.findByText('Quels équipements utilisez-vous ?')
  })

  it("échec d'envoi : message, réponses gardées, rien de retenu", async () => {
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[1]] })
    sendMock.mockRejectedValue(new TypeError('Failed to fetch'))
    renderPage()
    fireEvent.click(await screen.findByRole('radio', { name: /Pareil/ }))
    fireEvent.click(next())
    await screen.findByText("L'envoi n'a pas marché. Réessayez dans un moment.")
    expect(screen.getByRole('radio', { name: /Pareil/ }).getAttribute('aria-checked')).toBe('true')
    expect(storage.get('surveysSent')).toBeNull()
  })

  it('questionnaire fermé pendant le remplissage', async () => {
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[2]] })
    sendMock.mockRejectedValue({ message: 'questionnaire_closed' })
    renderPage()
    await screen.findByText('Une remarque ?')
    expect(next().textContent).toBe('Envoyer mes réponses')
    fireEvent.click(next())
    await waitFor(() => screen.getByText("Le questionnaire n'est pas ouvert en ce moment."))
  })

  it('pictogramme pour un équipement, pas pour une option ordinaire', async () => {
    fetchMock.mockResolvedValue({
      ...QUESTIONNAIRE,
      questions: [
        {
          ...QUESTIONNAIRE.questions[0],
          options: [
            { value: 'ampoule', label: { fr: 'Ampoule LED' } },
            { value: 'autre', label: { fr: 'Autre chose' } },
          ],
        },
      ],
    })
    renderPage()
    const ampoule = await screen.findByRole('checkbox', { name: 'Ampoule LED' })
    expect(ampoule.querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Autre chose' }).querySelector('svg')).toBeNull()
  })

  it('envoie le chauffage gardé sur le téléphone', async () => {
    storage.set('heating', 'collective')
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[2]] })
    sendMock.mockResolvedValue('r1')
    renderPage()
    await screen.findByText('Une remarque ?')
    fireEvent.click(next())
    await screen.findByText('Merci !')
    expect(sendMock).toHaveBeenCalledWith(expect.objectContaining({ heating: 'collective' }))
  })

  it('merci : ligne du partenaire seulement s’il est connu', async () => {
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[2]] })
    sendMock.mockResolvedValue('r1')
    partnerMock.mockReturnValue(MULHOUSE)
    renderPage()
    await screen.findByText('Une remarque ?')
    fireEvent.click(next())
    await screen.findByText('Résultats anonymes partagés avec : CCAS de Mulhouse')
  })

  it('merci sans partenaire : pas de ligne de partage', async () => {
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[2]] })
    sendMock.mockResolvedValue('r1')
    renderPage()
    await screen.findByText('Une remarque ?')
    fireEvent.click(next())
    await screen.findByText('Merci !')
    expect(screen.queryByText(/partagés avec/)).toBeNull()
  })

  it('compteurs : survey_open une fois, survey_sent après envoi réussi', async () => {
    fetchMock.mockResolvedValue(QUESTIONNAIRE)
    sendMock.mockResolvedValue('r1')
    renderPage()
    await screen.findByText('Quels équipements utilisez-vous ?')
    expect(trackMock).toHaveBeenCalledWith('survey_open', { once: true })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Kit robinet' }))
    fireEvent.click(next())
    expect(trackMock.mock.calls.filter(([e]) => e === 'survey_open')).toHaveLength(1)
    expect(trackMock).not.toHaveBeenCalledWith('survey_sent')
  })

  it('survey_sent après un envoi réussi, pas après un échec', async () => {
    fetchMock.mockResolvedValue({ ...QUESTIONNAIRE, questions: [QUESTIONNAIRE.questions[2]] })
    sendMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce('r1')
    renderPage()
    await screen.findByText('Une remarque ?')
    fireEvent.click(next())
    await screen.findByText("L'envoi n'a pas marché. Réessayez dans un moment.")
    expect(trackMock).not.toHaveBeenCalledWith('survey_sent')
    fireEvent.click(next())
    await screen.findByText('Merci !')
    expect(trackMock).toHaveBeenCalledWith('survey_sent')
  })
})

describe('« Précisez » sur le même écran que « Autre »', () => {
  const AVEC_AUTRE: PublicQuestionnaire = {
    id: 'qn2',
    title: 'Bilan à 3 mois',
    partner_id: null,
    questions: [
      {
        id: 'g',
        position: 1,
        type: 'multiple',
        label: { fr: 'Quels nouveaux gestes ?' },
        options: [
          { value: 'eteint_bloc', label: { fr: 'J’éteins le bloc' } },
          { value: 'autre', label: { fr: 'Autre geste' } },
        ],
        required: true,
        max_length: 280,
      },
      {
        id: 'p',
        position: 2,
        type: 'text',
        label: { fr: 'Précisez le geste' },
        options: [],
        required: false,
        max_length: 280,
      },
    ],
  }

  it('affiche le champ seulement quand « autre » est coché, et envoie le tout en un écran', async () => {
    fetchMock.mockResolvedValue(AVEC_AUTRE)
    sendMock.mockResolvedValue(undefined as never)
    renderPage()
    await screen.findByText('Quels nouveaux gestes ?')
    expect(screen.getByText('Question 1 sur 1')).toBeTruthy()
    expect(screen.queryByText('Précisez le geste')).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: /Autre geste/ }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Précisez le geste' }), { target: { value: 'Je lave à 30' } })
    fireEvent.click(next())
    await waitFor(() => expect(sendMock).toHaveBeenCalled())
    expect(sendMock.mock.calls[0][0].answers).toEqual([
      { question_id: 'g', value: ['autre'] },
      { question_id: 'p', value: 'Je lave à 30' },
    ])
  })
})

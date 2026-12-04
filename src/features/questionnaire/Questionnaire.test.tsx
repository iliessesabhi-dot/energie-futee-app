import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../lib/i18n'
import { storage } from '../../lib/storage'
import type { PublicQuestionnaire } from '../../types/domain'
import * as api from './api'
import QuestionnaireRoutes from './index'

vi.mock('./api', () => ({ fetchQuestionnaire: vi.fn(), sendResponse: vi.fn() }))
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
})

// Tests d'écran de l'éditeur : la base est simulée (vi.mock de lib/api).
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EditorQuestion } from '../lib/api'
import { Accounts } from './Accounts'
import { Partners } from './Partners'
import { QuestionnaireEdit } from './QuestionnaireEdit'

const answered: EditorQuestion = {
  id: 'q1',
  questionnaire_id: 'qn1',
  position: 1,
  type: 'single',
  label: { fr: 'Avez-vous posé les ampoules ?' },
  help: null,
  options: [
    { value: 'oui', label: { fr: 'Oui' } },
    { value: 'non', label: { fr: 'Non' } },
  ],
  required: true,
  active: true,
  max_length: 280,
  replaces_question_id: null,
  answers: 12,
}
const fresh: EditorQuestion = {
  ...answered,
  id: 'q2',
  position: 2,
  label: { fr: 'Une remarque ?' },
  type: 'text',
  options: [],
  answers: 0,
}

const api = vi.hoisted(() => ({
  getQuestionnaire: vi.fn(),
  listQuestions: vi.fn(),
  listPartners: vi.fn(),
  updatePartnerContact: vi.fn(),
  updatePartner: vi.fn(),
  createPartner: vi.fn(),
  listStaff: vi.fn(),
  listPendingInvites: vi.fn(),
  updateQuestion: vi.fn(),
  replaceQuestion: vi.fn(),
  createStaffAccount: vi.fn(),
  resetStaffPassword: vi.fn(),
}))
vi.mock('../lib/api', () => api)

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function renderEditor() {
  api.getQuestionnaire.mockResolvedValue({
    id: 'qn1',
    partner_id: null,
    title: 'Bilan à 3 mois',
    status: 'published',
    opens_on: null,
    closes_on: null,
    updated_at: '2026-12-04',
  })
  api.listQuestions.mockResolvedValue([answered, fresh])
  api.listPartners.mockResolvedValue([])
  return render(
    <MemoryRouter initialEntries={['/admin/questionnaires/qn1']}>
      <Routes>
        <Route path="/admin/questionnaires/:id" element={<QuestionnaireEdit />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('éditeur de questions', () => {
  it('une question avec réponses se remplace, une question neuve se supprime', async () => {
    renderEditor()
    await screen.findByText('Avez-vous posé les ampoules ?')
    expect(screen.getAllByRole('button', { name: 'Remplacer' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Supprimer' })).toHaveLength(1)
    expect(screen.getByText(/chaque modification est visible tout de suite/)).toBeTruthy()
  })

  it('modifier une question avec réponses : type figé, options gardées', async () => {
    renderEditor()
    await screen.findByText('Avez-vous posé les ampoules ?')
    fireEvent.click(screen.getAllByRole('button', { name: 'Modifier' })[0])
    expect((screen.getByLabelText('Type de question') as HTMLSelectElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Retirer' })).toBeNull()
    fireEvent.change(screen.getByLabelText('Question (français, obligatoire)'), {
      target: { value: 'Avez-vous posé l’ampoule ?' },
    })
    api.updateQuestion.mockResolvedValue(undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    await waitFor(() => expect(api.updateQuestion).toHaveBeenCalled())
    expect(api.updateQuestion.mock.calls[0][1].label).toEqual({ fr: 'Avez-vous posé l’ampoule ?' })
  })

  it('remplacer : le type redevient modifiable', async () => {
    renderEditor()
    await screen.findByText('Avez-vous posé les ampoules ?')
    fireEvent.click(screen.getByRole('button', { name: 'Remplacer' }))
    expect((screen.getByLabelText('Type de question') as HTMLSelectElement).disabled).toBe(false)
    api.replaceQuestion.mockResolvedValue(undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Créer la nouvelle question' }))
    await waitFor(() => expect(api.replaceQuestion).toHaveBeenCalledWith(answered, expect.anything()))
  })
})

describe('Créer un compte', () => {
  const me = {
    user_id: 'u1',
    email: 'asso@exemple.org',
    role: 'association' as const,
    partner_id: null,
    is_superadmin: false,
    display_name: null,
  }
  function renderAccounts(superadmin: boolean) {
    api.listStaff.mockResolvedValue([{ ...me, is_superadmin: superadmin }])
    api.listPendingInvites.mockResolvedValue([])
    api.listPartners.mockResolvedValue([{ id: 'p1', code: 'mulhouse', name: 'CCAS de Mulhouse', active: true }])
    return render(
      <MemoryRouter>
        <Accounts me={{ ...me, is_superadmin: superadmin }} />
      </MemoryRouter>,
    )
  }

  it('un admin ne crée que des partenaires', async () => {
    renderAccounts(false)
    await screen.findByText(/\(vous\)/)
    expect((screen.getByLabelText('Admin association') as HTMLInputElement).disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'ccas@mulhouse.fr' } })
    fireEvent.change(screen.getByLabelText('Structure'), { target: { value: 'p1' } })
    fireEvent.change(screen.getByLabelText('Mot de passe provisoire'), { target: { value: 'Provisoire2026' } })
    api.createStaffAccount.mockResolvedValue(undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte' }))
    await waitFor(() =>
      expect(api.createStaffAccount).toHaveBeenCalledWith({
        email: 'ccas@mulhouse.fr',
        display_name: null,
        role: 'partner',
        partner_id: 'p1',
        password: 'Provisoire2026',
      }),
    )
    await screen.findByText(/Mot de passe provisoire : Provisoire2026/)
  })

  it('refuse un mot de passe provisoire trop court', async () => {
    renderAccounts(false)
    await screen.findByText(/\(vous\)/)
    fireEvent.change(screen.getByLabelText('Adresse e-mail'), { target: { value: 'ccas@mulhouse.fr' } })
    fireEvent.change(screen.getByLabelText('Structure'), { target: { value: 'p1' } })
    fireEvent.change(screen.getByLabelText('Mot de passe provisoire'), { target: { value: 'court' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte' }))
    await screen.findByText(/au moins 10 caractères/)
    expect(api.createStaffAccount).not.toHaveBeenCalled()
  })

  it('le super-admin peut créer un admin association', async () => {
    renderAccounts(true)
    await screen.findByText(/\(vous\)/)
    const radio = screen.getByLabelText('Admin association') as HTMLInputElement
    expect(radio.disabled).toBe(false)
    fireEvent.click(radio)
    expect(screen.queryByLabelText('Structure')).toBeNull()
  })
})

describe('Contact pour les familles', () => {
  const partner = {
    id: 'p1',
    code: 'mulhouse',
    name: 'CCAS de Mulhouse',
    active: true,
    contact_phone: null,
    contact_hours: null,
    contact_place: null,
  }
  function renderPartners() {
    api.listPartners.mockResolvedValue([partner])
    return render(
      <MemoryRouter>
        <Partners />
      </MemoryRouter>,
    )
  }

  it('enregistre des valeurs nettoyées', async () => {
    renderPartners()
    await screen.findByText('Contact pour les familles')
    fireEvent.change(screen.getByLabelText('Téléphone'), { target: { value: ' 03 89 33 78 00 ' } })
    fireEvent.change(screen.getByLabelText('Horaires (français, facultatif)'), {
      target: { value: ' Lundi, 9 h à 12 h ' },
    })
    fireEvent.change(screen.getByLabelText('Lieu'), { target: { value: '   ' } })
    api.updatePartnerContact.mockResolvedValue(undefined)
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le contact' }))
    await waitFor(() =>
      expect(api.updatePartnerContact).toHaveBeenCalledWith('p1', {
        contact_phone: '03 89 33 78 00',
        contact_hours: { fr: 'Lundi, 9 h à 12 h' },
        contact_place: null,
      }),
    )
  })

  it('refuse un numéro invalide sans appeler la base', async () => {
    renderPartners()
    await screen.findByText('Contact pour les familles')
    fireEvent.change(screen.getByLabelText('Téléphone'), { target: { value: 'appelez-moi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer le contact' }))
    await screen.findByText(/Numéro de téléphone invalide/)
    expect(api.updatePartnerContact).not.toHaveBeenCalled()
  })
})

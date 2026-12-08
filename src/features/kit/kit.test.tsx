import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router'
import i18n from '../../lib/i18n'
import { getEquipment } from '../../lib/content'
import { resetPartnerCacheForTests } from '../../lib/partner'
import { storage } from '../../lib/storage'
import { resetTrackingForTests } from '../../lib/track'
import { EQUIPMENT_IDS } from '../../types/domain'
import KitRoutes from '.'
import { resetProgressCache } from './progress'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('../../lib/supabase', () => ({ supabase: { rpc } }))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/aide/*" element={<p>page aide</p>} />
        <Route path="/*" element={<KitRoutes />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(async () => {
  localStorage.clear()
  resetProgressCache()
  resetTrackingForTests()
  resetPartnerCacheForTests()
  rpc.mockReset().mockResolvedValue({ data: null, error: null })
  await act(() => i18n.changeLanguage('fr'))
})
afterEach(cleanup)

describe('accueil', () => {
  it('retient le logement et ouvre mon kit', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: /T4 et plus/ }))
    expect(storage.get('housing')).toBe('t4_plus')
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })

  it('affiche la structure qui a remis le kit', async () => {
    storage.set('partner', 'mulhouse')
    rpc.mockResolvedValue({ data: { name: 'CCAS de Mulhouse' }, error: null })
    renderAt('/')
    expect(await screen.findByText('Kit remis par : CCAS de Mulhouse')).toBeTruthy()
    expect(rpc).toHaveBeenCalledWith('get_partner_public', { p_code: 'mulhouse' })
  })

  it("n'appelle pas le serveur sans code partenaire", () => {
    renderAt('/')
    expect(rpc).not.toHaveBeenCalled()
  })

  it('retient le chauffage choisi, facultatif pour commencer', () => {
    renderAt('/')
    const boiler = screen.getByRole('button', { name: 'Chaudière chez moi' })
    expect(boiler.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(boiler)
    expect(storage.get('heating')).toBe('boiler')
    expect(boiler.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })

  it('commence sans chauffage choisi', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(storage.get('heating')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })

  it('propose le lien « Qui sommes-nous ? » sans partenaire ni CCAS écrit en dur', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Qui sommes-nous ?' }).getAttribute('href')).toBe('/qui-sommes-nous')
    expect(screen.queryByText(/CCAS/)).toBeNull()
  })

  it("change la langue et passe l'arabe en droite à gauche", async () => {
    renderAt('/')
    await act(async () => fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ar' } }))
    expect(document.documentElement.dir).toBe('rtl')
    expect(storage.get('lang')).toBe('ar')
  })
})

describe('changer ou recommencer', () => {
  it('depuis mon kit, on revient changer la langue et le logement', () => {
    storage.set('housing', 't1')
    renderAt('/kit')
    fireEvent.click(screen.getByRole('link', { name: /Changer la langue et le logement/ }))
    expect(screen.getByRole('button', { name: /Studio \/ T1/ }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: /T4 et plus/ }))
    expect(storage.get('housing')).toBe('t4_plus')
    fireEvent.click(screen.getByRole('button', { name: 'Revenir à mon kit' }))
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })

  it('tout recommencer efface le logement et la progression, après confirmation', () => {
    storage.set('housing', 't1')
    storage.set('heating', 'boiler')
    storage.setJson('kitProgress', { ampoule: { installed: true, at: '2026-12-09' } })
    storage.set('lang', 'fr')
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Repartir de zéro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(storage.get('housing')).toBe('t1')
    fireEvent.click(screen.getByRole('button', { name: 'Repartir de zéro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Oui, tout effacer' }))
    expect(storage.get('housing')).toBeNull()
    expect(storage.get('heating')).toBeNull()
    expect(storage.get('kitProgress')).toBeNull()
    expect(storage.get('lang')).toBe('fr')
    expect(screen.getByText("C'est effacé. Vous pouvez recommencer.")).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
  })

  it('pas de « Repartir de zéro » pour une première visite', () => {
    renderAt('/')
    expect(screen.queryByRole('button', { name: 'Repartir de zéro' })).toBeNull()
  })

  it('mon kit mène au questionnaire', () => {
    renderAt('/kit')
    expect(screen.getByRole('link', { name: /Donner mon avis/ }).getAttribute('href')).toBe('/q')
  })
})

describe('mon kit', () => {
  it('coche un équipement, met à jour la jauge et garde la progression', () => {
    storage.set('housing', 't1')
    renderAt('/kit')
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
    expect(screen.getByText(/Posez un premier équipement/)).toBeTruthy()
    expect(screen.queryByTestId('savings-amount')).toBeNull()
    expect(screen.queryByText(/Jusqu'à/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Bloc 4 prises coupe-veille/ }))
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1')
    expect(screen.getByTestId('savings-amount').textContent).toBe('28 € par an')
    expect(screen.getAllByText('Exemple').length).toBeGreaterThan(0)
    expect(JSON.parse(storage.get('kitProgress') ?? '{}')['coupe-veille'].installed).toBe(true)
  })

  it('relit la progression stockée', () => {
    storage.setJson('kitProgress', { ampoule: { installed: true, at: '2026-12-09' } })
    renderAt('/kit')
    expect(screen.getByText('1 posés sur 7')).toBeTruthy()
  })
})

describe('fiche', () => {
  it('affiche la consigne de sécurité, les 3 étapes et valide la pose', () => {
    renderAt('/kit/coupe-veille')
    expect(screen.getAllByRole('alert')[0].textContent).toContain('Jamais de radiateur')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: /Posé chez moi/ }))
    expect(JSON.parse(storage.get('kitProgress') ?? '{}')['coupe-veille'].installed).toBe(true)
  })

  it('renvoie vers mon kit pour un équipement inconnu', () => {
    renderAt('/kit/grille-pain')
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })
})

const markAll = (except: string[] = []) =>
  storage.setJson(
    'kitProgress',
    Object.fromEntries(
      EQUIPMENT_IDS.filter((id) => !except.includes(id)).map((id) => [id, { installed: true, at: '' }]),
    ),
  )

describe('mon kit : parcours', () => {
  it('commence par le plus facile, avec durée, « Kit reçu » et deux badges « à deux »', () => {
    renderAt('/kit')
    expect(screen.getByText('Commencez par les 4 plus faciles')).toBeTruthy()
    const first = screen.getAllByRole('listitem')[0]
    expect(first.textContent).toContain('Thermomètre')
    expect(first.textContent).toContain('Environ 1 min · Sans outil')
    expect(screen.getByText('Kit reçu')).toBeTruthy()
    expect(screen.getAllByText('À poser à deux')).toHaveLength(2)
  })

  it('masque « les 4 plus faciles » une fois les 4 posés', () => {
    markAll(['robinet', 'bas-de-porte', 'joint'])
    renderAt('/kit')
    expect(screen.queryByText('Commencez par les 4 plus faciles')).toBeNull()
  })

  it("en chauffage de l'immeuble, le titre change et le joint ne compte pas", () => {
    storage.set('housing', 't2_t3')
    storage.set('heating', 'collective')
    renderAt('/kit')
    expect(screen.getByText(/Économie estimée sur l'eau et l'électricité/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Joint portes et fenêtres/ }))
    expect(screen.getByText(/Posez un équipement pour l'eau ou l'électricité/)).toBeTruthy()
    expect(screen.queryByTestId('savings-amount')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Bloc 4 prises coupe-veille/ }))
    expect(screen.getByTestId('savings-amount').textContent).toBe('35 € par an')
  })

  it('cocher le 7e équipement ouvre Bravo', () => {
    markAll(['joint'])
    renderAt('/kit')
    fireEvent.click(screen.getByRole('button', { name: /Joint portes et fenêtres/ }))
    expect(screen.getByRole('heading', { name: 'Bravo !' })).toBeTruthy()
  })

  it('décocher puis recocher le 7e rouvre Bravo, sans boucle', () => {
    markAll()
    renderAt('/kit/joint')
    fireEvent.click(screen.getByRole('button', { name: 'Pas encore posé' }))
    fireEvent.click(screen.getByRole('button', { name: /Posé chez moi/ }))
    expect(screen.getByRole('heading', { name: 'Bravo !' })).toBeTruthy()
  })

  it('propose le rappel à 3 mois sous « Donner mon avis »', () => {
    renderAt('/kit')
    const link = screen.getByRole('link', { name: 'Ajouter un rappel à mon agenda' })
    expect(link.getAttribute('href')).toMatch(/^data:text\/calendar;charset=utf-8,BEGIN%3AVCALENDAR/)
    expect(link.getAttribute('download')).toBe('energie-futee-rappel.ics')
    expect(screen.getByText(/votre téléphone vous rappellera/)).toBeTruthy()
  })
})

describe('écran Bravo', () => {
  it('avec 7 posés : félicitations, rappel et astuces', () => {
    markAll()
    renderAt('/kit/bravo')
    expect(screen.getByRole('heading', { name: 'Bravo !' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ajouter un rappel à mon agenda' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Voir les astuces' }).getAttribute('href')).toBe('/ecogestes')
  })

  it('avec 6 posés : retour à Mon kit', () => {
    markAll(['joint'])
    renderAt('/kit/bravo')
    expect(screen.getByRole('heading', { name: 'Mon kit' })).toBeTruthy()
  })
})

describe('fiche : contenus du lot A', () => {
  const partnerInfo = {
    code: 'mulhouse',
    info: { name: 'CCAS de Mulhouse', phone: '03 89 00 00 00', hours: null, place: null },
  }

  it('chauffage collectif : le gain du thermomètre parle confort et santé', () => {
    storage.set('heating', 'collective')
    renderAt('/kit/thermometre')
    expect(screen.getByText(/19 °C : le bon repère/)).toBeTruthy()
  })

  it('sans chauffage collectif : le gain habituel', () => {
    renderAt('/kit/thermometre')
    expect(screen.getByText(/Un degré de moins/)).toBeTruthy()
  })

  it('bloc de prises : encadré d’alerte sur la box, toujours 3 étapes en liste', () => {
    renderAt('/kit/coupe-veille')
    const alerts = screen.getAllByRole('alert')
    expect(alerts.some((a) => a.textContent?.includes('box'))).toBe(true)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('thermomètre : contact du partenaire gardé sur le téléphone, même hors connexion', () => {
    storage.set('partner', 'mulhouse')
    storage.setJson('partnerInfo', partnerInfo)
    rpc.mockRejectedValue(new Error('hors connexion'))
    renderAt('/kit/thermometre')
    expect(screen.getByRole('link', { name: /Appeler/ }).getAttribute('href')).toBe('tel:0389000000')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('sans partenaire : pas de bloc de contact', () => {
    renderAt('/kit/thermometre')
    expect(screen.queryByTestId('partner-contact')).toBeNull()
  })

  it('compte fiche_open une seule fois, même après un nouveau rendu', () => {
    const { rerender } = renderAt('/kit/sablier')
    rerender(
      <MemoryRouter initialEntries={['/kit/sablier']}>
        <Routes>
          <Route path="/*" element={<KitRoutes />} />
        </Routes>
      </MemoryRouter>,
    )
    const opens = rpc.mock.calls.filter(([name, args]) => name === 'log_app_event' && args.p_event === 'fiche_open')
    expect(opens).toHaveLength(1)
    expect(opens[0][1]).toMatchObject({ p_equipment: 'sablier' })
  })

  it('la vidéo ne se charge qu’au clic', () => {
    expect(getEquipment('ampoule')!.video).toBe('/video/ampoule.mp4')
    const { container } = renderAt('/kit/ampoule')
    expect(container.querySelector('video')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Voir la vidéo' }))
    const video = container.querySelector('video')!
    expect(video.getAttribute('src')).toBe('/video/ampoule.mp4')
    expect(video.getAttribute('preload')).toBe('none')
    expect(video.getAttribute('aria-label')).toBe('Vidéo de pose, sans son')
  })

  it('la vidéo « comment ça marche » a son propre bouton', () => {
    const e = getEquipment('ampoule')!
    const saved = e.video
    delete e.video
    e.videoHow = '/video/ampoule-explication.mp4'
    try {
      const { container } = renderAt('/kit/ampoule')
      expect(screen.queryByRole('button', { name: 'Voir la vidéo' })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Comment ça marche' }))
      const video = container.querySelector('video')!
      expect(video.getAttribute('src')).toBe('/video/ampoule-explication.mp4')
      expect(video.getAttribute('aria-label')).toBe('Vidéo « comment ça marche », sans son')
    } finally {
      delete e.videoHow
      e.video = saved
    }
  })

  it('pas de bouton vidéo quand aucune vidéo n’existe', () => {
    const e = getEquipment('ampoule')!
    const saved = e.video
    delete e.video
    try {
      renderAt('/kit/ampoule')
      expect(screen.queryByRole('button', { name: 'Voir la vidéo' })).toBeNull()
    } finally {
      e.video = saved
    }
  })
})

describe('fiche : Écouter', () => {
  const voices = [{ lang: 'fr-FR', localService: true, name: 'fr' }]
  const fakeSynth = () => ({
    getVoices: () => voices,
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
  afterEach(() => {
    delete (window as { speechSynthesis?: unknown }).speechSynthesis
  })

  it('sans synthèse vocale : pas de bouton', () => {
    renderAt('/kit/sablier')
    expect(screen.queryByRole('button', { name: 'Écouter' })).toBeNull()
  })

  it('sans voix pour la langue (turc) : pas de bouton', async () => {
    Object.assign(window, { speechSynthesis: fakeSynth() })
    await act(() => i18n.changeLanguage('tr'))
    renderAt('/kit/sablier')
    expect(screen.queryByRole('button', { name: /Écouter|Dinle/ })).toBeNull()
  })

  it('avec une voix : lit la fiche puis permet d’arrêter', () => {
    const synth = fakeSynth()
    Object.assign(window, { speechSynthesis: synth })
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        text: string
        constructor(text: string) {
          this.text = text
        }
      },
    )
    try {
      renderAt('/kit/sablier')
      fireEvent.click(screen.getByRole('button', { name: 'Écouter' }))
      expect(synth.speak).toHaveBeenCalledTimes(1)
      fireEvent.click(screen.getByRole('button', { name: 'Arrêter' }))
      expect(synth.cancel).toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

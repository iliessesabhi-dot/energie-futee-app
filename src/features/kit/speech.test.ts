import { describe, expect, it } from 'vitest'
import { getEquipment } from '../../lib/content'
import { pickVoice, SPEECH_LANG, speechText } from './speech'

const voice = (lang: string, localService = true) => ({ lang, localService, name: lang }) as SpeechSynthesisVoice

describe('voix', () => {
  it('donne une langue de lecture à chaque langue', () => {
    expect(SPEECH_LANG).toEqual({
      fr: 'fr-FR',
      en: 'en-GB',
      ar: 'ar',
      tr: 'tr-TR',
      sq: 'sq-AL',
      de: 'de-DE',
      ro: 'ro-RO',
    })
  })

  it("renvoie null quand aucune voix n'existe pour la langue (albanais)", () => {
    expect(pickVoice([voice('fr-FR'), voice('en-US')], 'sq')).toBeNull()
    expect(pickVoice([], 'fr')).toBeNull()
  })

  it("accepte ar-SA pour l'arabe", () => {
    const ar = voice('ar-SA')
    expect(pickVoice([voice('fr-FR'), ar], 'ar')).toBe(ar)
  })

  it('ne prend que les voix du téléphone (une voix en ligne enverrait le texte sur internet)', () => {
    const net = voice('fr-FR', false)
    const local = voice('fr-CA', true)
    expect(pickVoice([net, local], 'fr')).toBe(local)
    expect(pickVoice([net], 'fr')).toBeNull()
  })

  it('ne confond pas deux langues qui commencent par les mêmes lettres', () => {
    expect(pickVoice([voice('fil-PH')], 'fr')).toBeNull()
  })
})

describe('texte lu', () => {
  it('contient le titre, la consigne, les 3 étapes, la consigne en plus et le gain', () => {
    const e = getEquipment('coupe-veille')!
    const text = speechText(e, 'fr', e.gain)
    expect(text).toContain(e.title.fr)
    expect(text).toContain(e.notice.text.fr)
    for (const s of e.steps) expect(text).toContain(s.text.fr)
    expect(text).toContain(e.extra!.text.fr)
    expect(text).toContain(e.gain.fr)
  })

  it('sans consigne en plus, ne laisse pas de trou', () => {
    const e = getEquipment('ampoule')!
    expect(speechText(e, 'fr', e.gain)).not.toMatch(/\.\s*\.|undefined/)
  })
})

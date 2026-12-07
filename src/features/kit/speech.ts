// Bouton « Écouter » (proposition 12) : lecture de la fiche par la voix du téléphone (Web Speech API).
// Rien n'est envoyé : la synthèse se fait sur l'appareil. Sans voix pour la langue (souvent l'albanais),
// le bouton n'apparaît pas.
import { useCallback, useEffect, useState } from 'react'
import { tr } from '../../lib/i18n'
import type { Equipment, I18nText, Lang } from '../../types/domain'

export const SPEECH_LANG: Record<Lang, string> = {
  fr: 'fr-FR',
  en: 'en-GB',
  ar: 'ar',
  tr: 'tr-TR',
  sq: 'sq-AL',
  de: 'de-DE',
  ro: 'ro-RO',
}

/** Voix de la langue (`ar` accepte `ar-SA`…) ; la voix locale, qui marche sans réseau, passe devant. */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const code = SPEECH_LANG[lang].split('-')[0].toLowerCase()
  const matching = voices.filter((v) => {
    const l = v.lang.replace('_', '-').toLowerCase()
    return l === code || l.startsWith(`${code}-`)
  })
  return matching.find((v) => v.localService) ?? matching[0] ?? null
}

const sentence = (s: string) => {
  const text = s.trim()
  return /[.!?…:]$/.test(text) ? text : `${text}.`
}

/** Ce que la voix lit : titre, consigne, 3 étapes, consigne en plus, gain. */
export function speechText(e: Equipment, lang: Lang, gain: I18nText): string {
  return [
    tr(e.title, lang),
    tr(e.notice.text, lang),
    ...e.steps.map((s) => tr(s.text, lang)),
    e.extra ? tr(e.extra.text, lang) : '',
    tr(gain, lang),
  ]
    .filter((s) => s.trim())
    .map(sentence)
    .join(' ')
}

const synth = (): SpeechSynthesis | null =>
  typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

export function useSpeech(lang: Lang) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null)
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    const s = synth()
    if (!s) return
    const update = () => setVoice(pickVoice(s.getVoices(), lang))
    update()
    s.addEventListener?.('voiceschanged', update)
    return () => s.removeEventListener?.('voiceschanged', update)
  }, [lang])

  const stop = useCallback(() => {
    synth()?.cancel()
    setSpeaking(false)
  }, [])

  // Arrêt au démontage et quand la langue change
  useEffect(() => stop, [stop, lang])

  const speak = useCallback(
    (text: string) => {
      const s = synth()
      if (!s || !voice) return
      s.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.voice = voice
      u.lang = voice.lang
      u.onend = () => setSpeaking(false)
      u.onerror = () => setSpeaking(false)
      setSpeaking(true)
      s.speak(u)
    },
    [voice],
  )

  return { available: voice !== null, speaking, speak, stop }
}

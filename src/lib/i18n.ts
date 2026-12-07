import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LANG, LANGS, type I18nText, type Lang } from '../types/domain'
import { isLang, isRtl } from './languages'
import { storage } from './storage'

/** Espaces de noms : un fichier JSON par écran dans locales/<langue>/<ns>.json */
export const NAMESPACES = ['common', 'accueil', 'kit', 'aide', 'ecogestes', 'questionnaire', 'apropos'] as const
export type Namespace = (typeof NAMESPACES)[number]

const files = import.meta.glob<Record<string, unknown>>('../../locales/*/*.json', { eager: true, import: 'default' })

const resources: Record<string, Record<string, Record<string, unknown>>> = {}
for (const [path, data] of Object.entries(files)) {
  const m = path.match(/locales\/([a-z]{2})\/([a-z]+)\.json$/)
  if (!m) continue
  const [, lng, ns] = m
  ;(resources[lng] ??= {})[ns] = data
}

/** Applique la langue au document : lang et sens d'écriture (RTL pour l'arabe). */
export function applyDocumentLang(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = isRtl(lang) ? 'rtl' : 'ltr'
}

/**
 * Première langue du téléphone que l'app connaît (navigator.languages : « ar-MA » → « ar »), sinon le français.
 * Sert seulement tant que la personne n'a pas choisi : son choix est gardé et passe devant (proposition 12).
 */
export function detectLang(languages: readonly string[] | undefined | null): Lang {
  for (const l of languages ?? []) {
    const code = typeof l === 'string' ? l.toLowerCase().split(/[-_]/)[0] : ''
    if (isLang(code)) return code
  }
  return DEFAULT_LANG
}

const saved = storage.get('lang')
const initial: Lang = isLang(saved)
  ? saved
  : detectLang(typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [])

void i18n.use(initReactI18next).init({
  resources,
  lng: initial,
  fallbackLng: DEFAULT_LANG,
  supportedLngs: [...LANGS],
  ns: [...NAMESPACES],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
  returnNull: false,
})

applyDocumentLang(initial)
i18n.on('languageChanged', (lng) => {
  if (isLang(lng)) {
    applyDocumentLang(lng)
    storage.set('lang', lng)
  }
})

/** Texte d'un contenu traduit (fiches, FAQ, questions) avec repli sur le français. */
export function tr(text: I18nText | null | undefined, lang: Lang = (i18n.language as Lang) || DEFAULT_LANG): string {
  if (!text) return ''
  return text[lang] ?? text.fr
}

export default i18n

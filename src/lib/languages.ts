import { LANGS, RTL_LANGS, type Lang } from '../types/domain'

/**
 * Nom de chaque langue écrit dans cette langue, et code court affiché en gris dans la grille de choix.
 * `flag` n'est plus affiché (revue design du 4 déc.) ; gardé pour ne pas casser le contrat.
 */
export const LANGUAGE_INFO: Record<Lang, { native: string; flag: string; short: string }> = {
  fr: { native: 'Français', flag: '🇫🇷', short: 'FR' },
  en: { native: 'English', flag: '🇬🇧', short: 'EN' },
  ar: { native: 'العربية', flag: 'ع', short: 'AR' },
  tr: { native: 'Türkçe', flag: '🇹🇷', short: 'TR' },
  sq: { native: 'Shqip', flag: '🇦🇱', short: 'SQ' },
  de: { native: 'Deutsch', flag: '🇩🇪', short: 'DE' },
  ro: { native: 'Română', flag: '🇷🇴', short: 'RO' },
}

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v)
export const isRtl = (lang: Lang) => RTL_LANGS.includes(lang)
export { LANGS }

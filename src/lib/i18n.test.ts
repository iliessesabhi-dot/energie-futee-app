// Vérifie les fichiers de langue : mêmes clés que le français, pas de clé inventée,
// variables {{x}} identiques. Les clés manquantes sont tolérées (repli sur le français) et listées.
import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { LANGS } from '../types/domain'
import { NAMESPACES } from './i18n'

const root = join(__dirname, '../../locales')
const flatten = (o: Record<string, unknown>, p = ''): Record<string, string> =>
  Object.entries(o).reduce<Record<string, string>>((acc, [k, v]) => {
    const key = p ? `${p}.${k}` : k
    if (v && typeof v === 'object') Object.assign(acc, flatten(v as Record<string, unknown>, key))
    else acc[key] = String(v)
    return acc
  }, {})
const load = (lang: string, ns: string) => flatten(JSON.parse(readFileSync(join(root, lang, `${ns}.json`), 'utf8')))
const vars = (s: string) => (s.match(/{{\s*\w+\s*}}/g) ?? []).sort().join(',')

describe('locales', () => {
  it('un dossier par langue, un fichier par écran', () => {
    expect(
      readdirSync(root)
        .filter((d) => !d.includes('.'))
        .sort(),
    ).toEqual([...LANGS].sort())
    for (const lang of LANGS) for (const ns of NAMESPACES) expect(() => load(lang, ns)).not.toThrow()
  })

  const missing: string[] = []
  for (const lang of LANGS.filter((l) => l !== 'fr')) {
    for (const ns of NAMESPACES) {
      it(`${lang}/${ns} : aucune clé hors du français, mêmes variables`, () => {
        const fr = load('fr', ns)
        const other = load(lang, ns)
        for (const [k, v] of Object.entries(other)) {
          expect(fr, `clé inconnue ${lang}/${ns}:${k}`).toHaveProperty([k])
          expect(vars(v), `variables ${lang}/${ns}:${k}`).toBe(vars(fr[k]))
        }
        for (const k of Object.keys(fr)) if (!(k in other)) missing.push(`${lang}/${ns}:${k}`)
      })
    }
  }
  it('rapport des traductions manquantes (information)', () => {
    if (missing.length) console.info(`${missing.length} traductions manquantes (repli sur le français)`)
    expect(true).toBe(true)
  })
})

describe('detectLang (langue du téléphone, proposition 12)', () => {
  it('prend la première langue connue de l’app, sans la région', async () => {
    const { detectLang } = await import('./i18n')
    expect(detectLang(['ar-MA', 'fr-FR'])).toBe('ar')
    expect(detectLang(['es-ES', 'tr-TR'])).toBe('tr')
    expect(detectLang(['sq'])).toBe('sq')
    expect(detectLang(['de_CH'])).toBe('de')
    expect(detectLang(['RO-ro'])).toBe('ro')
  })
  it('revient au français si aucune langue ne convient', async () => {
    const { detectLang } = await import('./i18n')
    expect(detectLang(['es-ES', 'it'])).toBe('fr')
    expect(detectLang([])).toBe('fr')
    expect(detectLang(undefined)).toBe('fr')
  })
})

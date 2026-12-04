// Garde-fou arabe : AGENTS.md impose les propriétés logiques (ms-, me-, ps-, pe-, start-, end-, text-start).
// Une classe ml-, mr-, left-, right-, text-left… casse la mise en page en arabe. Ce test lit le code de src/.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { expect, test } from '@playwright/test'

const RACINE = join(import.meta.dirname, '..', '..')
const INTERDITES =
  /(?<![\w-])(?:[a-z0-9]+:)*-?(m[lr]|p[lr]|left|right|text-(?:left|right)|border-[lr]|rounded-[lr]|rounded-[tb][lr]|scroll-[mp][lr]|float-(?:left|right)|clear-(?:left|right))(?:-[\w./[\]%-]+)?(?![\w-])/g

function fichiers(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiers(join(dossier, e.name)) : /\.tsx$/.test(e.name) ? [join(dossier, e.name)] : [],
  )
}

/** Classes trouvées dans className="…", className={`…`} et les chaînes des tables de variantes. */
function classes(source: string) {
  const chaines = source.match(/(["'`])(?:(?!\1)[^\\\n]|\\.)*\1/g) ?? []
  return chaines.flatMap((c) => c.slice(1, -1).split(/\s+/)).filter(Boolean)
}

test('aucune classe gauche/droite dans src/ (propriétés logiques seulement)', () => {
  const fautes: string[] = []
  for (const fichier of fichiers(join(RACINE, 'src'))) {
    const source = readFileSync(fichier, 'utf8')
    for (const classe of classes(source)) {
      INTERDITES.lastIndex = 0
      if (/^[a-z0-9:[\]-]+(?:\/[\d.]+)?$/.test(classe) && INTERDITES.test(classe)) {
        fautes.push(`${relative(RACINE, fichier)} : ${classe}`)
      }
    }
  }
  expect(fautes, 'Utilisez ms-/me-/ps-/pe-/start-/end-/text-start/text-end').toEqual([])
})

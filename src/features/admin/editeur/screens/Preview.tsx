import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Card } from '../../../../ui'
import { tr } from '../../../../lib/i18n'
import { LANGS, LANGUAGE_INFO } from '../../../../lib/languages'
import { ROUTES } from '../../../../routes'
import type { Lang } from '../../../../types/domain'
import { AdminShell } from '../components/AdminShell'
import { Messages } from '../components/Field'
import { getQuestionnaire, listQuestions } from '../lib/api'
import { useLoad } from '../lib/useLoad'

const FACES = { fr: ['Pas content', 'Moyen', 'Content'] }

/**
 * Aperçu des questions actives dans une langue, comme une famille les lira.
 * Une traduction manquante retombe sur le français : elle est signalée ici.
 */
export function Preview() {
  const { id = '' } = useParams()
  const [lang, setLang] = useState<Lang>('fr')
  const { data, error } = useLoad(() => Promise.all([getQuestionnaire(id), listQuestions(id)]), id)
  const [q, questions] = data ?? [null, []]
  const active = questions.filter((x) => x.active)
  const missing = active.filter((x) => !x.label[lang]).length

  return (
    <AdminShell title={`Aperçu${q ? ` : ${q.title}` : ''}`}>
      <Link to={`${ROUTES.adminEditeur}/${id}`} className="inline-flex min-h-touch items-center text-bleu underline">
        ← Retour à l’éditeur
      </Link>
      {error && <Messages errors={[error]} />}
      <div role="group" aria-label="Langue de l’aperçu" className="flex flex-wrap gap-2">
        {LANGS.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={l === lang}
            onClick={() => setLang(l)}
            className={`min-h-touch rounded-md border-2 px-3 font-semibold ${
              l === lang ? 'border-bleu bg-bleu text-blanc' : 'border-ligne bg-blanc text-bleu'
            }`}
          >
            {LANGUAGE_INFO[l].short}
          </button>
        ))}
      </div>
      {lang !== 'fr' && missing > 0 && (
        <p className="rounded-md border-s-4 border-orange bg-creme p-3">
          {missing} question(s) sans traduction en {LANGUAGE_INFO[lang].native} : le français s’affiche à la place.
        </p>
      )}
      <div lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} className="mx-auto max-w-[480px] space-y-4">
        {active.map((x, i) => (
          <Card key={x.id} number={i + 1}>
            <p className="pt-2 text-lg font-bold text-bleu">
              {tr(x.label, lang)}
              {x.required && ' *'}
            </p>
            {x.help && <p className="text-gris">{tr(x.help, lang)}</p>}
            <ul className="mt-3 space-y-2">
              {x.type === 'faces3' &&
                FACES.fr.map((f) => (
                  <li key={f} className="rounded-md border border-ligne p-3" lang="fr">
                    {f}
                  </li>
                ))}
              {(x.type === 'single' || x.type === 'multiple') &&
                x.options.map((o) => (
                  <li key={o.value} className="flex min-h-touch items-center gap-3 rounded-md border border-ligne p-3">
                    <span
                      aria-hidden
                      className={`size-5 border-2 border-bleu ${x.type === 'single' ? 'rounded-pill' : 'rounded-sm'}`}
                    />
                    {tr(o.label, lang)}
                  </li>
                ))}
              {x.type === 'text' && (
                <li className="min-h-24 rounded-md border border-ligne p-3 text-gris">
                  Texte libre, {x.max_length} caractères maximum
                </li>
              )}
            </ul>
          </Card>
        ))}
        {data && active.length === 0 && <p>Aucune question active.</p>}
      </div>
    </AdminShell>
  )
}

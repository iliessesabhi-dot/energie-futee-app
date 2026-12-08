import { Notice } from '../../../../ui'
import { faqLabel } from '../lib/api'
import type { FaqCount } from '../lib/useDashboard'
import { TYPE_LABELS } from '../lib/labels'
import { heatingBars, housingBars, langBars, questionBlocks, type QuestionMeta } from '../lib/stats'
import type { PartnerStats } from '../../../../types/domain'
import { hasImpact, impactData } from '../lib/impact'
import { BarList, Panel, Tile } from './Bars'
import { ImpactView } from './ImpactView'

/** Chiffres agrégés : utilisé par le tableau de bord et par le bilan PDF. */
export function StatsView({ stats, metas }: { stats: PartnerStats; metas: QuestionMeta[] }) {
  if (stats.below_threshold) {
    return (
      <Notice level="info" title={`Moins de ${stats.threshold} réponses sur cette période`}>
        Pour protéger l’anonymat des familles, les chiffres s’affichent à partir de {stats.threshold} réponses. Réponses
        reçues pour l’instant : {stats.total}.
      </Notice>
    )
  }
  if (stats.total === 0) {
    return <Notice title="Aucune réponse sur cette période">Changez la période ou le partenaire.</Notice>
  }

  const blocks = questionBlocks(stats, metas)
  const impact = impactData(stats, metas)
  const housing = housingBars(stats)
  const heating = heatingBars(stats)
  const langs = langBars(stats)
  const nonFr = langs.filter((l) => l.key !== 'fr').reduce((s, l) => s + l.count, 0)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile value={stats.total} label="Questionnaires reçus" />
        <Tile value={langs.length} label="Langues utilisées" />
        <Tile value={`${stats.total ? Math.round((nonFr / stats.total) * 100) : 0} %`} label="Hors français" />
        <Tile value={blocks.length} label="Questions analysées" />
      </div>

      <div className="grid gap-4 md:grid-cols-3 print:grid-cols-3">
        <Panel title="Logement">
          <BarList bars={housing} label="Réponses par taille de logement" />
        </Panel>
        <Panel title="Chauffage">
          <BarList bars={heating} label="Réponses par type de chauffage" />
        </Panel>
        <Panel title="Langue de l’app">
          <BarList bars={langs} label="Réponses par langue" />
        </Panel>
      </div>

      {hasImpact(impact) && <ImpactView data={impact} />}

      <h2 className="text-xl font-bold text-bleu">Réponses par question</h2>
      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        {blocks.map((q) => (
          <Panel
            key={q.id}
            title={q.label}
            note={[
              TYPE_LABELS[q.type],
              `${q.answered} personne${q.answered > 1 ? 's' : ''}`,
              q.multiple ? 'plusieurs choix possibles' : '',
              q.active ? '' : 'question désactivée',
            ]
              .filter(Boolean)
              .join(' · ')}
          >
            <BarList bars={q.bars} label={q.label} />
          </Panel>
        ))}
      </div>
    </div>
  )
}

/** Écran Dépannage (association seulement) : questions consultées et problèmes non réglés. */
export function FaqView({ faq }: { faq: { top: FaqCount[]; unresolved: FaqCount[] } }) {
  if (faq.top.length === 0 && faq.unresolved.length === 0) return null
  const list = (items: FaqCount[]) =>
    items.length === 0 ? (
      <p className="text-gris">Aucun.</p>
    ) : (
      <ol className="space-y-1">
        {items.map((f) => (
          <li key={f.id} className="flex justify-between gap-3">
            <span>{faqLabel(f.id)}</span>
            <span className="font-semibold tabular-nums text-bleu">{f.count}</span>
          </li>
        ))}
      </ol>
    )
  return (
    <>
      <h2 className="text-xl font-bold text-bleu">Dépannage</h2>
      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        <Panel title="Questions les plus consultées" note="Compteur anonyme, 10 premières.">
          {list(faq.top)}
        </Panel>
        <Panel title="Problèmes non réglés par équipement" note="Clics sur « Mon problème n’est pas réglé ».">
          {list(faq.unresolved)}
        </Panel>
      </div>
    </>
  )
}

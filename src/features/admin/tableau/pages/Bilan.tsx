import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, Notice } from '../../../../ui'
import type { Partner, StaffMember } from '../../../../types/domain'
import { FaqView, StatsView } from '../components/StatsView'
import { frDate } from '../lib/labels'
import { isoDay, periodText } from '../lib/filters'
import { useDashboard, useFilters } from '../lib/useDashboard'

/**
 * Bilan d'impact imprimable. « Télécharger en PDF » ouvre l'impression du navigateur :
 * choisir « Enregistrer au format PDF ». Pas de bibliothèque PDF à charger.
 */
export function Bilan({ staff, partners }: { staff: StaffMember; partners: Partner[] }) {
  const { filters, range } = useFilters(staff)
  const state = useDashboard(staff, filters, range)
  const [params] = useSearchParams()
  const partnerId = staff.role === 'partner' ? staff.partner_id : filters.partnerId
  const who = partnerId ? (partners.find((p) => p.id === partnerId)?.name ?? 'Partenaire') : 'Tous les partenaires'
  const query = params.toString()
  const [today] = useState(() => isoDay(new Date()))

  return (
    <article className="space-y-6 print:space-y-4">
      <style>{'@page { size: A4; margin: 14mm }'}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to={`..${query ? `?${query}` : ''}`} relative="path" className="font-semibold text-bleu underline">
          ← Retour au tableau de bord
        </Link>
        <div className="flex items-center gap-3">
          <p className="text-sm text-gris">Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».</p>
          <Button onClick={() => window.print()} disabled={state.status !== 'ready'}>
            Télécharger en PDF
          </Button>
        </div>
      </div>

      <header className="flex items-center gap-4 border-b-4 border-orange pb-4 print:[print-color-adjust:exact]">
        <img src="/img/logo.webp" alt="" className="h-16 w-auto" />
        <div>
          <p className="font-semibold text-orange-fonce">Énergie Futée · Bilan d’impact</p>
          <h1 className="text-2xl font-bold text-bleu">{who}</h1>
          <p className="text-gris">
            Questionnaire de suivi, {periodText(range)} · édité le {frDate(today)}
          </p>
        </div>
      </header>

      {state.status === 'loading' && <p className="text-gris">Chargement des chiffres…</p>}
      {state.status === 'error' && (
        <Notice level="alert" title="Chiffres indisponibles">
          {state.message}
        </Notice>
      )}
      {state.status === 'ready' && (
        <>
          <StatsView stats={state.data.stats} metas={state.data.metas} />
          {state.data.faq && <FaqView faq={state.data.faq} />}
        </>
      )}

      <footer className="border-t border-ligne pt-3 text-sm text-gris">
        Chiffres agrégés et anonymes : aucune donnée personnelle des familles (ni nom, ni téléphone, ni heure).
        {state.status === 'ready' &&
          !state.data.stats.below_threshold &&
          ` Seuil d’affichage : ${state.data.stats.threshold} réponses.`}
      </footer>
    </article>
  )
}

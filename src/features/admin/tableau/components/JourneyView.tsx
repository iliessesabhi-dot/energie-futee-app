import { getEquipment } from '../../../../lib/content'
import { EVENT_LABELS, frDate } from '../lib/labels'
import { hasJourney, type Bar, type JourneyStats } from '../lib/stats'
import { BarList, Panel, Tile } from './Bars'

/** Parcours dans l'app (association seulement) : compteurs anonymes, sans identifiant. */
export function JourneyView({ journey }: { journey: JourneyStats }) {
  if (!hasJourney(journey)) return null
  const { totals, byEquipment, weeks } = journey
  const maxWeek = Math.max(1, ...weeks.map((w) => w.installed))
  const bars: Bar[] = weeks.map((w) => ({
    key: w.week,
    label: `Semaine du ${frDate(w.week)}`,
    count: w.installed,
    pct: Math.round((w.installed / maxWeek) * 100),
  }))
  return (
    <>
      <h2 className="text-xl font-bold text-bleu">Parcours dans l’app</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5 print:grid-cols-5">
        <Tile value={totals.qr_kit} label={EVENT_LABELS.qr_kit} />
        <Tile value={totals.fiche_open} label={EVENT_LABELS.fiche_open} />
        <Tile value={totals.installed - totals.uninstalled} label="Poses cochées moins décochées" />
        <Tile value={totals.survey_open} label={EVENT_LABELS.survey_open} />
        <Tile value={totals.survey_sent} label={EVENT_LABELS.survey_sent} />
      </div>
      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        <Panel title="Par équipement">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="text-gris">
                <th scope="col" className="py-1 text-start font-semibold">
                  Équipement
                </th>
                <th scope="col" className="py-1 text-end font-semibold">
                  Fiches ouvertes
                </th>
                <th scope="col" className="py-1 text-end font-semibold">
                  Cochées
                </th>
                <th scope="col" className="py-1 text-end font-semibold">
                  Décochées
                </th>
              </tr>
            </thead>
            <tbody>
              {byEquipment.map((e) => (
                <tr key={e.id} className="border-t border-ligne">
                  <th scope="row" className="py-1 text-start font-semibold">
                    {getEquipment(e.id)?.title.fr ?? e.id}
                  </th>
                  <td className="py-1 text-end tabular-nums">{e.fiche_open}</td>
                  <td className="py-1 text-end tabular-nums">{e.installed}</td>
                  <td className="py-1 text-end tabular-nums">{e.uninstalled}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Poses cochées par semaine">
          {bars.length === 0 ? (
            <p className="text-gris">Aucune pose cochée.</p>
          ) : (
            <BarList bars={bars} label="Poses cochées par semaine" count />
          )}
        </Panel>
      </div>
      <p className="text-sm text-gris">
        Compteur anonyme, sans identifiant : un foyer qui ouvre 5 fois compte 5 fois. Une case cochée n’est pas un
        équipement posé : lisez des tendances.
      </p>
    </>
  )
}

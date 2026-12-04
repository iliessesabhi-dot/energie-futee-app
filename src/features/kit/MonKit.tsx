// Écran 2 (maquette 1) : le plateau reprend les 7 cases de la boîte du kit.
// Toucher une case ou « À poser » coche l'équipement ; toucher la ligne ouvre la fiche.
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { equipements } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { ficheUrl } from '../../routes'
import type { Lang } from '../../types/domain'
import { Gauge, Header, Notice, Screen } from '../../ui'
import { EquipmentIcon, UiIcon } from './components/icons'
import { Savings } from './components/Savings'
import { TabBar } from './components/TabBar'
import { readHousing, useKitProgress } from './progress'

export default function MonKit() {
  const { t, i18n } = useTranslation(['kit', 'accueil', 'common'])
  const lang = i18n.language as Lang
  const { installed, isInstalled, toggle } = useKitProgress()
  const housing = readHousing()
  const total = equipements.length

  return (
    <Screen
      header={
        <Header
          title={t('title')}
          end={housing ? <span className="text-sm text-bleu-clair">{t(`accueil:housing.${housing}`)}</span> : null}
        />
      }
      footer={<TabBar />}
    >
      <section className="space-y-3 rounded-lg bg-creme p-4">
        <div className="grid grid-cols-7 gap-1.5">
          {equipements.map((e) => {
            const on = isInstalled(e.id)
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={on}
                aria-label={tr(e.title, lang)}
                onClick={() => toggle(e.id)}
                className={`relative grid aspect-[3/4] min-h-touch place-items-center rounded-sm border-2 ${
                  on ? 'border-bleu bg-bleu text-blanc' : 'border-dashed border-ligne text-gris'
                }`}
              >
                <EquipmentIcon id={e.id} />
                {on && (
                  <span
                    aria-hidden
                    className="absolute -top-1 -end-1 size-3 rounded-pill border-2 border-creme bg-orange"
                  />
                )}
              </button>
            )
          })}
        </div>
        <Gauge value={installed.length} max={total} label={t('progress', { count: installed.length, total })} />
        <Savings installed={installed} housing={housing ?? 't2_t3'} />
      </section>

      <ul className="divide-y divide-ligne rounded-lg border border-ligne bg-blanc">
        {equipements.map((e) => {
          const on = isInstalled(e.id)
          return (
            <li key={e.id} className="flex items-center gap-3 p-3">
              <Link to={ficheUrl(e.id)} className="flex min-h-touch min-w-0 flex-1 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-creme text-bleu">
                  <EquipmentIcon id={e.id} />
                </span>
                <span className="min-w-0">
                  <span className="block leading-tight font-semibold text-bleu">{tr(e.title, lang)}</span>
                  <span className="block text-sm text-gris">{tr(e.specs, lang)}</span>
                  {e.notice.level === 'alert' && (
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-alerte">
                      <UiIcon name="warn" className="size-4" />
                      {t('common:safety')}
                    </span>
                  )}
                </span>
              </Link>
              <button
                type="button"
                aria-pressed={on}
                aria-label={`${tr(e.title, lang)} : ${on ? t('status.installed') : t('status.todo')}`}
                onClick={() => toggle(e.id)}
                className={`inline-flex min-h-touch shrink-0 items-center gap-1 rounded-md border-2 px-3 text-sm font-bold ${
                  on ? 'border-ok bg-ok text-blanc' : 'border-ligne bg-fond text-gris'
                }`}
              >
                {on && <UiIcon name="check" className="size-4" />}
                {on ? t('status.installed') : t('status.todo')}
              </button>
            </li>
          )
        })}
      </ul>

      <Notice level="info">{t('common:progressOnPhone')}</Notice>
    </Screen>
  )
}

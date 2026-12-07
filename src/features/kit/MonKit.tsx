// Écran 2 (maquette 1) : le plateau reprend les 7 cases de la boîte du kit.
// Toucher une case ou « À poser » coche l'équipement ; toucher la ligne ouvre la fiche.
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { readHeating } from '../../lib/heating'
import { equipements } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { ficheUrl, ROUTES } from '../../routes'
import type { Lang } from '../../types/domain'
import { Gauge, Header, Notice, Screen, TabBar } from '../../ui'
import { EquipmentIcon, UiIcon } from './components/icons'
import { EffortLine, TwoPeopleBadge } from './components/EquipmentMeta'
import { ReminderLink } from './components/ReminderLink'
import { Savings } from './components/Savings'
import { LANGUAGE_INFO } from '../../lib/languages'
import { readHousing, useKitProgress } from './progress'

export default function MonKit() {
  const { t, i18n } = useTranslation(['kit', 'accueil', 'common'])
  const lang = i18n.language as Lang
  const { installed, isInstalled, toggle } = useKitProgress()
  const navigate = useNavigate()
  const housing = readHousing()
  const heating = readHeating()
  const easyDone = equipements.slice(0, 4).every((e) => isInstalled(e.id))
  const total = equipements.length

  return (
    <Screen
      wide
      header={
        <Header
          title={t('title')}
          end={
            <Link
              to={ROUTES.accueil}
              className="flex min-h-touch items-center gap-1 rounded-md border border-ligne bg-blanc px-3 text-bleu! hover:border-bleu"
            >
              <UiIcon name="gear" className="size-5" />
              <span className="sr-only">{t('settings')} : </span>
              <span>
                {housing ? `${t(`accueil:housing.${housing}`)} · ` : ''}
                {LANGUAGE_INFO[lang]?.short ?? 'FR'}
              </span>
            </Link>
          }
        />
      }
      footer={<TabBar />}
    >
      <div className="space-y-4 md:grid md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-6 md:space-y-0">
        <section className="md:col-start-1 md:row-start-1 space-y-3 rounded-lg bg-surface p-4">
          {/* Les 7 cases de la boîte (décor) : on coche depuis la liste, aux cibles tactiles de 48 px */}
          <div aria-hidden className="grid grid-cols-7 gap-1.5">
            {equipements.map((e) => {
              const on = isInstalled(e.id)
              return (
                <span
                  key={e.id}
                  className={`relative grid aspect-[3/4] place-items-center rounded-sm border ${
                    on ? 'border-bleu bg-bleu text-blanc' : 'border-ligne bg-blanc text-bleu'
                  }`}
                >
                  <EquipmentIcon id={e.id} />
                  {on && (
                    <span className="absolute -end-1 -top-1 size-3 rounded-pill border-2 border-surface bg-orange" />
                  )}
                </span>
              )
            })}
          </div>
          <Gauge
            value={installed.length}
            max={total}
            start={t('received')}
            label={t('progress', { count: installed.length, total })}
          />
          <Savings installed={installed} housing={housing ?? 't2_t3'} heating={heating} />
        </section>

        <div className="md:col-start-2 md:row-span-3 md:row-start-1 space-y-2">
          {!easyDone && <p className="text-lg font-semibold text-bleu">{t('easyFirst')}</p>}
          <ul className="divide-y divide-ligne rounded-lg border border-ligne bg-blanc">
            {equipements.map((e) => {
              const on = isInstalled(e.id)
              return (
                <li key={e.id} className="flex items-center gap-3 p-3">
                  <Link
                    to={ficheUrl(e.id)}
                    className="group -m-1 flex min-h-touch min-w-0 flex-1 items-center gap-3 rounded-md p-1 transition-colors hover:bg-surface active:bg-surface"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface text-bleu">
                      <EquipmentIcon id={e.id} />
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-tight font-semibold text-bleu">{tr(e.title, lang)}</span>
                      <EffortLine equipment={e} lang={lang} className="block text-sm text-gris" />
                      {e.twoPeople && <TwoPeopleBadge className="me-2" />}
                      {e.notice.level === 'alert' && (
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-alerte">
                          <UiIcon name="warn" className="size-4" />
                          {t('common:safety')}
                        </span>
                      )}
                    </span>
                    <UiIcon
                      name="next"
                      className="ms-auto size-5 shrink-0 text-gris transition-transform group-hover:translate-x-0.5 group-hover:text-bleu rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                    />
                  </Link>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`${tr(e.title, lang)} : ${on ? t('status.installed') : t('status.todo')}`}
                    onClick={() => {
                      if (toggle(e.id)) navigate(ROUTES.bravo)
                    }}
                    className={`inline-flex min-h-touch shrink-0 items-center gap-1 rounded-md border px-3 text-sm font-semibold transition-colors ${
                      on ? 'border-ok bg-ok text-blanc' : 'border-ligne bg-blanc text-bleu hover:border-bleu'
                    }`}
                  >
                    {on && <UiIcon name="check" className="size-4" />}
                    {on ? t('status.installed') : t('status.todo')}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="md:col-start-1 md:row-start-2">
          <Notice level="info">{t('common:progressOnPhone')}</Notice>
        </div>

        <section className="space-y-2 rounded-lg md:col-start-1 md:row-start-3 md:self-start border border-ligne bg-blanc p-4">
          <h2 className="text-lg font-semibold text-bleu">{t('survey.title')}</h2>
          <p>{t('survey.text')}</p>
          <Link
            to={ROUTES.questionnaire}
            className="flex min-h-touch items-center justify-center gap-2 rounded-md border border-bleu bg-blanc px-5 text-lg font-semibold text-bleu"
          >
            {t('survey.action')}
            <UiIcon name="next" className="size-5 rtl:-scale-x-100" />
          </Link>
          <ReminderLink />
          <p className="text-sm text-gris">{t('reminder.hint')}</p>
        </section>
      </div>
    </Screen>
  )
}

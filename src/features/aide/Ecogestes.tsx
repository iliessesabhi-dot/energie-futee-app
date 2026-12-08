// Écran Écogestes et aides : étiquette énergie, ce qui consomme le plus, bons gestes, aides sociales.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { ecogestes } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { readHeating } from '../../lib/heating'
import type { Lang } from '../../types/domain'
import { Card, Header, Screen, TabBar } from '../../ui'
import { useKitProgress } from '../kit/progress'
import { EnergyLabel } from './components/EnergyLabel'
import { Icon } from './components/Icon'
import { useAdoptedTips } from './lib/adopted'
import { pickWeeklyTip } from './lib/weeklyTip'

export function Ecogestes() {
  const { t, i18n } = useTranslation('ecogestes')
  const lang = i18n.language as Lang
  const { hash } = useLocation()
  const { installed } = useKitProgress()
  const { isAdopted, toggle } = useAdoptedTips()
  const [today] = useState(() => new Date())
  const weekly = ecogestes.tips.length
    ? pickWeeklyTip(ecogestes.tips, { date: today, installed, heating: readHeating() })
    : null

  // Lien direct vers les aides (/ecogestes#aides) depuis le dépannage
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash])

  return (
    <Screen header={<Header title={t('title')} />} footer={<TabBar />}>
      {weekly && (
        <Card tone="creme">
          <section aria-labelledby="eco-weekly" className="flex items-start gap-3">
            <Icon name={weekly.icon} className="size-8 shrink-0 text-bleu" />
            <div>
              <h2 id="eco-weekly" className="text-lg font-semibold text-bleu">
                {t('weekly.title')}
              </h2>
              <p>{tr(weekly.text, lang)}</p>
            </div>
          </section>
        </Card>
      )}

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-bleu">{t('energyLabel.title')}</h2>
        <EnergyLabel content={ecogestes.energyLabel} lang={lang} />
      </Card>

      <section aria-labelledby="eco-top" className="space-y-2">
        <h2 id="eco-top" className="text-lg font-semibold text-bleu">
          {t('top.title')}
        </h2>
        <ol className="divide-y divide-ligne rounded-lg border border-ligne">
          {ecogestes.topConsumers.map((c, i) => (
            <li key={c.id} className="flex items-start gap-3 p-4">
              <span
                aria-hidden
                className="grid size-7 shrink-0 place-items-center rounded-pill bg-bleu text-sm font-semibold text-blanc"
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-bleu">{tr(c.title, lang)}</p>
                <p>{tr(c.tip, lang)}</p>
              </div>
              <Icon name={c.icon} className="size-6 shrink-0 text-gris" />
            </li>
          ))}
        </ol>
      </section>

      {ecogestes.tips.length > 0 && (
        <section aria-labelledby="eco-tips" className="space-y-2">
          <h2 id="eco-tips" className="text-lg font-semibold text-bleu">
            {t('tips.title')}
          </h2>
          <ul className="divide-y divide-ligne">
            {ecogestes.tips.map((tip) => (
              <li key={tip.id} className="flex items-start gap-3 py-3">
                <Icon name={tip.icon} className="size-6 text-bleu" />
                <div className="min-w-0 flex-1">
                  <p>{tr(tip.text, lang)}</p>
                  {tip.gain && <p className="text-sm font-semibold text-ok">{tr(tip.gain, lang)}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      aria-pressed={isAdopted(tip.id)}
                      onClick={() => toggle(tip.id)}
                      className="inline-flex min-h-touch min-w-touch items-center gap-2 rounded-md border border-bleu px-4 font-semibold text-bleu aria-pressed:bg-bleu aria-pressed:text-blanc"
                    >
                      {t('tips.doIt')}
                      <span className="sr-only">: {tr(tip.text, lang)}</span>
                    </button>
                    {isAdopted(tip.id) && (
                      <span className="rounded-pill border border-ok px-3 py-1 font-semibold text-ok">
                        ✓ {t('tips.adopted')}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="aides" aria-labelledby="eco-aids" className="scroll-mt-20 space-y-2">
        <h2 id="eco-aids" className="text-lg font-semibold text-bleu">
          {t('aids.title')}
        </h2>
        <ul className="divide-y divide-ligne rounded-lg border border-ligne bg-blanc">
          {ecogestes.aids.map((a) => (
            <li key={a.id} className="p-3">
              <p className="font-semibold text-bleu">{tr(a.title, lang)}</p>
              <p className="text-gris">{tr(a.text, lang)}</p>
              <div className="mt-1 flex flex-wrap gap-x-4">
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-touch items-center gap-1 font-semibold text-bleu underline"
                >
                  {t('aids.open')}
                  <span className="sr-only">: {tr(a.title, lang)}</span>
                  <Icon name="go" className="size-4 rtl:-scale-x-100" />
                </a>
                {a.phone && (
                  <a
                    href={`tel:${a.phone.replace(/\s/g, '')}`}
                    className="inline-flex min-h-touch items-center font-semibold text-bleu underline"
                  >
                    {t('aids.call')} <bdi dir="ltr">{a.phone}</bdi>
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  )
}

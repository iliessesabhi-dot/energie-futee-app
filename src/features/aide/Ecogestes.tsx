// Écran Écogestes et aides : étiquette énergie, ce qui consomme le plus, bons gestes, aides sociales.
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { ecogestes } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { ROUTES } from '../../routes'
import type { Lang } from '../../types/domain'
import { Card, Header, Screen } from '../../ui'
import { EnergyLabel } from './components/EnergyLabel'
import { Icon } from './components/Icon'

export function Ecogestes() {
  const { t, i18n } = useTranslation('ecogestes')
  const lang = i18n.language as Lang
  const navigate = useNavigate()
  const { hash } = useLocation()

  // Lien direct vers les aides (/ecogestes#aides) depuis le dépannage
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash])

  return (
    <Screen header={<Header title={t('title')} onBack={() => navigate(ROUTES.kit)} />}>
      <Card>
        <h2 className="mb-3 text-lg font-bold text-bleu">{t('energyLabel.title')}</h2>
        <EnergyLabel content={ecogestes.energyLabel} lang={lang} />
      </Card>

      <section aria-labelledby="eco-top" className="space-y-4">
        <h2 id="eco-top" className="text-lg font-bold text-bleu">
          {t('top.title')}
        </h2>
        <ol className="space-y-4">
          {ecogestes.topConsumers.map((c, i) => (
            <li key={c.id}>
              <Card number={i + 1} className="flex items-start gap-3 pt-5">
                <Icon name={c.icon} className="size-7 text-orange-fonce" />
                <div>
                  <p className="font-bold text-bleu">{tr(c.title, lang)}</p>
                  <p>{tr(c.tip, lang)}</p>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {ecogestes.tips.length > 0 && (
        <section aria-labelledby="eco-tips" className="space-y-2">
          <h2 id="eco-tips" className="text-lg font-bold text-bleu">
            {t('tips.title')}
          </h2>
          <ul className="space-y-2">
            {ecogestes.tips.map((tip) => (
              <li key={tip.id} className="flex items-start gap-3 rounded-md bg-creme p-3">
                <Icon name={tip.icon} className="size-6 text-bleu" />
                <div>
                  <p>{tr(tip.text, lang)}</p>
                  {tip.gain && <p className="text-sm font-semibold text-ok">{tr(tip.gain, lang)}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="aides" aria-labelledby="eco-aids" className="scroll-mt-20 space-y-2">
        <h2 id="eco-aids" className="text-lg font-bold text-bleu">
          {t('aids.title')}
        </h2>
        <ul className="divide-y divide-ligne rounded-lg border border-ligne bg-blanc shadow-card">
          {ecogestes.aids.map((a) => (
            <li key={a.id} className="p-3">
              <p className="font-bold text-bleu">{tr(a.title, lang)}</p>
              <p className="text-gris">{tr(a.text, lang)}</p>
              <div className="mt-1 flex flex-wrap gap-x-4">
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-touch items-center gap-1 font-semibold text-orange-fonce underline"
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

      <Link to={ROUTES.aide} className="inline-flex min-h-touch items-center font-semibold text-bleu underline">
        {t('depannage')}
      </Link>
    </Screen>
  )
}

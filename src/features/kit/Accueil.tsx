// Écran 1 (maquette 1) : accueil ouvert par le QR du kit. Langue et logement en deux touches, sans compte.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { readHeating, saveHeating } from '../../lib/heating'
import { usePartnerPublic } from '../../lib/partner'
import { storage } from '../../lib/storage'
import { ROUTES } from '../../routes'
import { HEATING_TYPES, HOUSING_SIZES, type HeatingType, type HousingSize } from '../../types/domain'
import { Button, Header, LanguagePicker, Notice, Screen } from '../../ui'
import { UiIcon } from './components/icons'
import { readHousing, resetKit, useKitProgress } from './progress'

/** Nombre de barres « pièces » dessinées à côté de chaque taille de logement */
const ROOMS: Record<HousingSize, number> = { t1: 1, t2_t3: 3, t4_plus: 4 }

export default function Accueil() {
  const { t } = useTranslation(['accueil', 'common'])
  const navigate = useNavigate()
  const [housing, setHousing] = useState<HousingSize | null>(readHousing)
  const [heating, setHeating] = useState<HeatingType | null>(readHeating)
  const partner = usePartnerPublic()?.name
  const { installed } = useKitProgress()
  const [returning] = useState(() => housing !== null || heating !== null || installed.length > 0)
  const [reset, setReset] = useState<'idle' | 'ask' | 'done'>('idle')
  const canReset = returning && (housing !== null || heating !== null || installed.length > 0)

  const doReset = () => {
    resetKit()
    setHousing(null)
    setHeating(null)
    setReset('done')
  }

  const pick = (h: HousingSize) => {
    setHousing(h)
    storage.set('housing', h)
  }

  const pickHeating = (h: HeatingType) => {
    setHeating(h)
    saveHeating(h)
  }

  return (
    <Screen wide header={<Header />}>
      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:space-y-0">
        <div className="space-y-4">
          <div>
            <h1 className="sr-only">{t('common:appName')}</h1>
            <h2 className="text-xl leading-tight font-semibold text-bleu">{t('welcome')}</h2>
            <p className="mt-1 text-gris">{t('subtitle')}</p>
          </div>

          {partner && (
            <p className="flex items-center gap-2 rounded-md bg-bleu-clair/50 px-3 py-2 text-sm text-bleu">
              <UiIcon name="box" className="size-5 shrink-0" />
              {t('partner', { partner })}
            </p>
          )}

          <LanguagePicker />
        </div>

        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-lg font-semibold text-bleu">{t('housing.title')}</legend>
            <div className="grid gap-2">
              {HOUSING_SIZES.map((h) => {
                const active = housing === h
                return (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pick(h)}
                    className={`flex min-h-touch items-center gap-3 rounded-md border px-3 py-2 text-start ${
                      active ? 'border-bleu bg-surface' : 'border-ligne bg-blanc'
                    }`}
                  >
                    <span className="flex-1">
                      <span className="block font-semibold text-bleu">{t(`housing.${h}`)}</span>
                      <span className="block text-sm text-gris">{t(`housing.${h}Hint`)}</span>
                    </span>
                    <span aria-hidden className="flex gap-0.5">
                      {Array.from({ length: ROOMS[h] }, (_, i) => (
                        <i key={i} className={`h-5 w-2 rounded-sm ${active ? 'bg-bleu' : 'bg-ligne'}`} />
                      ))}
                    </span>
                  </button>
                )
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-lg font-semibold text-bleu">{t('heating.title')}</legend>
            <div className="grid grid-cols-2 gap-2">
              {HEATING_TYPES.map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={heating === h}
                  onClick={() => pickHeating(h)}
                  className={`flex min-h-touch items-center rounded-md border px-3 py-2 text-start font-semibold text-bleu ${
                    heating === h ? 'border-bleu bg-surface' : 'border-ligne bg-blanc'
                  }`}
                >
                  {t(`heating.${h}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <Button block onClick={() => navigate(ROUTES.kit)}>
            {returning && reset !== 'done' ? t('continue') : t('common:actions.start')}
          </Button>

          {reset === 'ask' ? (
            <div
              role="group"
              aria-label={t('reset.action')}
              className="space-y-2 rounded-md border border-alerte/30 bg-alerte-fond p-3"
            >
              <p className="font-semibold text-alerte">{t('reset.question')}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setReset('idle')}>
                  {t('reset.cancel')}
                </Button>
                <Button onClick={doReset}>{t('reset.confirm')}</Button>
              </div>
            </div>
          ) : reset === 'done' ? (
            <Notice level="ok">{t('reset.done')}</Notice>
          ) : (
            canReset && (
              <Button block variant="ghost" onClick={() => setReset('ask')}>
                {t('reset.action')}
              </Button>
            )
          )}

          <p className="flex items-start gap-2 text-sm text-gris">
            <UiIcon name="lock" className="mt-0.5 size-4 shrink-0" />
            {t('common:privacy.noAccount')}
          </p>
          <Link to={ROUTES.apropos} className="flex min-h-touch items-center font-semibold text-bleu underline">
            {t('common:about')}
          </Link>
        </div>
      </div>
    </Screen>
  )
}

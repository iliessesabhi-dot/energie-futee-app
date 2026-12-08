// Écran 3 (maquette 1) : fiche de pose. Photo, consigne (sécurité en rouge), 3 étapes FALC, validation.
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { equipements, faq, getEquipment } from '../../lib/content'
import { isCollective, readHeating } from '../../lib/heating'
import { tr } from '../../lib/i18n'
import { hasContact, usePartnerPublic } from '../../lib/partner'
import { trackEvent } from '../../lib/track'
import { aideUrl, ficheUrl, ROUTES } from '../../routes'
import type { Equipment, Lang, PartnerPublic } from '../../types/domain'
import { Button, Card, Header, Notice, PartnerContact, Screen, TabBar } from '../../ui'
import { EquipmentIcon, UiIcon } from './components/icons'
import { EffortLine, TwoPeopleBadge } from './components/EquipmentMeta'
import { useKitProgress } from './progress'
import { speechText, useSpeech } from './speech'

/** Photo EQWERGY de l'équipement (fond blanc) ; si elle ne charge pas, le pictogramme la remplace. */
function Photo({ equipment, lang }: { equipment: Equipment; lang: Lang }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="grid aspect-[4/3] w-full place-items-center overflow-hidden rounded-lg border border-ligne bg-blanc text-bleu">
      {failed ? (
        <EquipmentIcon id={equipment.id} className="size-24" />
      ) : (
        <img
          src={equipment.image}
          alt={tr(equipment.imageAlt, lang)}
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      )}
    </div>
  )
}

/** Vidéo de pose ou « comment ça marche » : rien n'est chargé avant le clic. */
function Video({ src, how = false }: { src: string; how?: boolean }) {
  const { t } = useTranslation('kit')
  const [shown, setShown] = useState(false)
  if (!shown)
    return (
      <Button block variant="secondary" onClick={() => setShown(true)}>
        {t(how ? 'sheet.videoHow' : 'sheet.video')}
      </Button>
    )
  return (
    <video
      src={src}
      muted
      loop
      playsInline
      autoPlay
      controls
      preload="none"
      aria-label={t(how ? 'sheet.videoHowLabel' : 'sheet.videoLabel')}
      className="w-full rounded-lg"
    />
  )
}

/** Consigne en plus d’une fiche, avec le contact du partenaire si la consigne le demande et s’il est connu. */
function ExtraNotice({
  extra,
  lang,
  partner,
}: {
  extra: NonNullable<Equipment['extra']>
  lang: Lang
  partner: PartnerPublic | null
}) {
  const { t } = useTranslation('common')
  return (
    <Notice level={extra.level} title={extra.level === 'alert' ? t('safety') : undefined}>
      <p>{tr(extra.text, lang)}</p>
      {extra.contact && hasContact(partner) && (
        <div className="mt-3">
          <PartnerContact partner={partner} />
        </div>
      )}
    </Notice>
  )
}

/** Lien vers le dépannage de cet équipement s'il existe, sinon vers l'accueil du dépannage. */
const helpUrl = (id: string) => (faq.entries.some((e) => e.id === id) ? aideUrl(id) : ROUTES.aide)

export default function Fiche() {
  const { equipmentId = '' } = useParams()
  const { t, i18n } = useTranslation(['kit', 'common'])
  const navigate = useNavigate()
  const { isInstalled, set } = useKitProgress()
  const equipment = getEquipment(equipmentId)
  const lang = i18n.language as Lang
  const partner = usePartnerPublic()
  const { available, speaking, speak, stop } = useSpeech(lang)

  // Compteur anonyme : une fois par fiche et par ouverture de l'app
  useEffect(() => {
    if (equipment) trackEvent('fiche_open', { equipment: equipment.id, once: true })
  }, [equipment])
  // Changer de fiche coupe la voix
  useEffect(() => stop, [equipmentId, stop])

  if (!equipment) return <Navigate to={ROUTES.kit} replace />

  const index = equipements.indexOf(equipment)
  const next = equipements[index + 1]
  const on = isInstalled(equipment.id)
  const gain = isCollective(readHeating()) && equipment.gainCollective ? equipment.gainCollective : equipment.gain

  return (
    <Screen
      wide
      header={
        <Header
          title={tr(equipment.title, lang)}
          onBack={() => navigate(ROUTES.kit)}
          end={
            <span className="text-sm text-bleu-clair">
              <bdi dir="ltr">{t('sheet.position', { n: index + 1, total: equipements.length })}</bdi>
            </span>
          }
        />
      }
      footer={<TabBar />}
    >
      <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-6 md:space-y-0">
        <div className="space-y-4">
          <Photo key={equipment.id} equipment={equipment} lang={lang} />
          <p className="text-gris">{tr(equipment.specs, lang)}</p>
          <p className="text-gris">
            <EffortLine equipment={equipment} lang={lang} />
            {equipment.twoPeople && <TwoPeopleBadge className="ms-2" />}
          </p>
          {equipment.video && <Video key={equipment.id} src={equipment.video} />}
          {equipment.videoHow && <Video key={`${equipment.id}-how`} src={equipment.videoHow} how />}

          <Notice
            level={equipment.notice.level}
            title={equipment.notice.level === 'alert' ? t('common:safety') : undefined}
          >
            {tr(equipment.notice.text, lang)}
          </Notice>
          {equipment.extra?.level === 'alert' && <ExtraNotice extra={equipment.extra} lang={lang} partner={partner} />}
        </div>

        <div className="space-y-4">
          {available && (
            <Button
              block
              variant="secondary"
              onClick={() => (speaking ? stop() : speak(speechText(equipment, lang, gain)))}
            >
              {speaking ? t('sheet.stopListening') : t('sheet.listen')}
            </Button>
          )}
          <ol className="space-y-3">
            {equipment.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-pill bg-bleu font-semibold text-blanc"
                >
                  {i + 1}
                </span>
                <p className="pt-0.5">
                  <span className="sr-only">{t('sheet.step', { n: i + 1 })} : </span>
                  {tr(step.text, lang)}
                </p>
              </li>
            ))}
          </ol>

          {equipment.extra?.level === 'info' && <ExtraNotice extra={equipment.extra} lang={lang} partner={partner} />}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={!on}
              onClick={() => set(equipment.id, false)}
              className="min-h-touch rounded-md border border-bleu bg-blanc px-2 font-semibold text-bleu"
            >
              {t('sheet.markNotInstalled')}
            </button>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => {
                if (set(equipment.id, true)) navigate(ROUTES.bravo)
              }}
              className="inline-flex min-h-touch items-center justify-center gap-1 rounded-md border border-ok bg-ok px-2 font-semibold text-blanc hover:brightness-110"
            >
              {on && <UiIcon name="check" className="size-5" />}
              {t('sheet.markInstalled')}
            </button>
          </div>

          <Card tone="creme">
            <p className="text-sm font-semibold text-gris">{t('sheet.gain')}</p>
            <p className="text-bleu">{tr(gain, lang)}</p>
          </Card>

          <Link
            to={helpUrl(equipment.id)}
            className="flex min-h-touch items-center gap-2 font-semibold text-bleu underline"
          >
            <UiIcon name="help" className="size-5" />
            {t('sheet.needHelp')}
          </Link>

          {next ? (
            <Button block variant="secondary" onClick={() => navigate(ficheUrl(next.id))}>
              {t('sheet.next')}
              <UiIcon name="next" className="size-5 rtl:-scale-x-100" />
            </Button>
          ) : (
            <Button block variant="secondary" onClick={() => navigate(ROUTES.kit)}>
              {t('sheet.backToKit')}
            </Button>
          )}
        </div>
      </div>
    </Screen>
  )
}

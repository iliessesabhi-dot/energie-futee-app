// Écran « Bravo » : les 7 équipements sont posés. Ni confettis, ni points, ni badge : un merci et la suite.
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { ROUTES } from '../../routes'
import { Button, Header, Screen, TabBar } from '../../ui'
import { ReminderLink } from './components/ReminderLink'
import { UiIcon } from './components/icons'
import { isComplete, useKitProgress } from './progress'

export default function Bravo() {
  const { t } = useTranslation('kit')
  const navigate = useNavigate()
  const { progress } = useKitProgress()
  if (!isComplete(progress)) return <Navigate to={ROUTES.kit} replace />

  return (
    <Screen header={<Header title={t('bravo.title')} onBack={() => navigate(ROUTES.kit)} />} footer={<TabBar />}>
      <div className="space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-24 place-items-center rounded-pill bg-ok-fond text-ok">
            <UiIcon name="check" className="size-16" />
          </span>
          <p className="text-xl font-semibold text-bleu">{t('bravo.text')}</p>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-bleu">{t('bravo.next')}</h2>
          <p>{t('bravo.habit')}</p>
          <ReminderLink />
          <Link to={ROUTES.ecogestes} className="flex min-h-touch items-center font-semibold text-bleu underline">
            {t('bravo.tips')}
          </Link>
          <Button block onClick={() => navigate(ROUTES.kit)}>
            {t('bravo.back')}
          </Button>
        </section>
      </div>
    </Screen>
  )
}

// Lot A — point d'entrée (accueil, mon kit, fiches). Ce dossier appartient au lot A (voir AGENTS.md).
// Écran provisoire du lot 0 : il montre les composants de base et sert de vérification visuelle.
import { useTranslation } from 'react-i18next'
import { Button, Card, Gauge, Header, LanguagePicker, Notice, Screen } from '../../ui'

export default function KitRoutes() {
  const { t } = useTranslation(['accueil', 'common', 'kit'])
  return (
    <Screen header={<Header kicker={t('common:slogan')} title={t('common:appName')} />}>
      <h2 className="text-xl font-bold text-bleu">{t('accueil:welcome')}</h2>
      <p>{t('accueil:subtitle')}</p>
      <LanguagePicker />
      <Card number={2} tone="creme">
        <p className="font-semibold text-bleu">Bloc 4 prises coupe-veille</p>
        <Gauge value={3} max={7} label={t('kit:progress', { count: 3, total: 7 })} />
      </Card>
      <Notice level="alert" title="Jamais de radiateur ni de four" />
      <Button block>{t('common:actions.start')}</Button>
      <p className="text-sm text-gris">{t('common:privacy.noAccount')}</p>
    </Screen>
  )
}

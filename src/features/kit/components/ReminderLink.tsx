// « Ajouter un rappel à mon agenda » : fichier .ics fabriqué sur le téléphone, rien n'est envoyé.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { storage } from '../../../lib/storage'
import { buildReminderIcs, reminderHref, surveyUrl } from '../reminder'

export function ReminderLink() {
  const { t } = useTranslation('kit')
  const [now] = useState(() => new Date())
  const url = surveyUrl(window.location.origin, storage.get('partner'))
  const ics = buildReminderIcs({
    now,
    summary: t('reminder.summary'),
    description: t('reminder.description', { url }),
    url,
    uid: `rappel-${now.getTime()}@energie-futee`,
  })
  return (
    <a
      href={reminderHref(ics)}
      download="energie-futee-rappel.ics"
      className="flex min-h-touch items-center font-semibold text-bleu underline"
    >
      {t('reminder.action')}
    </a>
  )
}

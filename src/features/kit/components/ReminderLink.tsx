// « Ajouter un rappel à mon agenda » : fichier .ics fabriqué sur le téléphone, rien n'est envoyé.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { storage } from '../../../lib/storage'
import { buildReminderIcs, reminderHref, surveyUrl } from '../reminder'

const randomId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)

export function ReminderLink() {
  const { t } = useTranslation('kit')
  // Date et identifiant fixés au premier affichage (identifiant au hasard : rien sur l'heure ni sur le téléphone)
  const [{ now, uid }] = useState(() => ({ now: new Date(), uid: randomId() }))
  const url = surveyUrl(window.location.origin, storage.get('partner'))
  const ics = buildReminderIcs({
    now,
    summary: t('reminder.summary'),
    description: t('reminder.description', { url }),
    url,
    uid: `rappel-${uid}@energie-futee`,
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

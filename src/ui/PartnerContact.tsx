// Contact de la structure qui a remis le kit (proposition 7) : nom, bouton d'appel, horaires, lieu.
// Utilisé par le dépannage (« problème pas réglé »), la fiche thermomètre et la page Qui sommes-nous.
// Données : usePartnerPublic() (src/lib/partner.ts). N'afficher que si hasContact(partner).
// Textes saisis au back-office dans des <bdi> : « 2 rue… » reste dans l'ordre sur un écran en arabe.
import { useTranslation } from 'react-i18next'
import { tr } from '../lib/i18n'
import type { Lang, PartnerPublic } from '../types/domain'

export function PartnerContact({ partner }: { partner: PartnerPublic }) {
  const { t, i18n } = useTranslation('common')
  const lang = i18n.language as Lang
  const tel = partner.phone?.replace(/[^\d+]/g, '')
  return (
    <div className="space-y-3" data-testid="partner-contact">
      <p className="text-lg leading-tight font-semibold text-bleu">
        <bdi>{partner.name}</bdi>
      </p>
      {partner.phone && tel && (
        <a
          href={`tel:${tel}`}
          className="flex min-h-touch items-center justify-center gap-2 rounded-md bg-orange-fonce px-4 text-lg font-semibold text-blanc hover:brightness-110"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
          </svg>
          {t('contact.call')} <bdi dir="ltr">{partner.phone}</bdi>
        </a>
      )}
      {(partner.hours || partner.place) && (
        <dl className="space-y-2">
          {partner.hours && (
            <div>
              <dt className="text-sm text-gris">{t('contact.hours')}</dt>
              <dd>
                <bdi>{tr(partner.hours, lang)}</bdi>
              </dd>
            </div>
          )}
          {partner.place && (
            <div>
              <dt className="text-sm text-gris">{t('contact.place')}</dt>
              <dd>
                <bdi>{partner.place}</bdi>
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}

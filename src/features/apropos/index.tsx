// Page « Qui sommes-nous » (proposition 17, lot F) : qui porte le projet, d'où vient le kit, qui l'a remis,
// ce que deviennent les réponses. Des faits vérifiés seulement ; photos réelles (content/apropos.json), jamais
// d'image de planète ni de « fabriqué en France » sans preuve.
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { about } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { hasContact, usePartnerPublic } from '../../lib/partner'
import { aideUrl, ROUTES } from '../../routes'
import type { Lang } from '../../types/domain'
import { Header, PartnerContact, Screen, TabBar } from '../../ui'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t border-ligne pt-4 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-semibold text-bleu">{title}</h2>
      {children}
    </section>
  )
}

export default function AproposPage() {
  const { t, i18n } = useTranslation(['apropos', 'common'])
  const lang = i18n.language as Lang
  const navigate = useNavigate()
  const partner = usePartnerPublic()
  const back = () => (window.history.length > 1 ? navigate(-1) : navigate(ROUTES.accueil))

  return (
    <Screen header={<Header title={t('title')} onBack={back} />} footer={<TabBar />}>
      {about.photos.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {about.photos.map((p) => (
            <figure key={p.src} className="space-y-1">
              <img src={p.src} alt={tr(p.alt, lang)} loading="lazy" className="w-full rounded-lg object-cover" />
              {p.caption && <figcaption className="text-sm text-gris">{tr(p.caption, lang)}</figcaption>}
            </figure>
          ))}
        </div>
      )}

      <div className="space-y-4">
        <Section title={t('project.title')}>
          <p>{t('project.text')}</p>
        </Section>

        <Section title={t('kit.title')}>
          <p>{t('kit.text')}</p>
          <p>{t('kit.esat')}</p>
        </Section>

        <Section title={t('partner.title')}>
          {partner ? <p className="font-semibold text-bleu">{partner.name}</p> : <p>{t('partner.none')}</p>}
        </Section>

        <Section title={t('answers.title')}>
          <ul className="list-disc space-y-1 ps-5">
            <li>{t('answers.anonymous')}</li>
            <li>{t('answers.france')}</li>
            <li>{t('answers.use')}</li>
            <li>{t('answers.counters')}</li>
          </ul>
          <p className="font-semibold text-bleu">{t('noAds')}</p>
        </Section>

        <Section title={t('contact.title')}>
          {hasContact(partner) && <PartnerContact partner={partner} />}
          <Link
            to={aideUrl('appli')}
            className="inline-flex min-h-touch items-center font-semibold text-bleu underline underline-offset-4"
          >
            {t('common:nav.aide')}
          </Link>
        </Section>
      </div>
    </Screen>
  )
}

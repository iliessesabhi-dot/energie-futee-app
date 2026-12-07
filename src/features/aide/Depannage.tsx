// Écran Dépannage : choix de l'équipement, puis arbre de questions par boutons (pas de chatbot).
// L'étape en cours est dans l'URL (/aide/<entrée>?n=<nœud>) : le bouton retour du téléphone remonte d'un cran.
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { faq } from '../../lib/content'
import { tr } from '../../lib/i18n'
import { hasContact, usePartnerPublic } from '../../lib/partner'
import { aideUrl, ROUTES } from '../../routes'
import type { FaqAnswerNode, FaqQuestionNode, Lang } from '../../types/domain'
import { Button, Card, Header, Notice, PartnerContact, Screen, TabBar } from '../../ui'
import { Icon } from './components/Icon'
import { findEntry, notSolvedId, resolveNode } from './lib/faqTree'
import { logFaqView } from './lib/faqViews'

const choiceClass =
  'flex min-h-touch w-full items-center justify-between gap-3 rounded-md border border-ligne bg-blanc px-4 py-3 text-start font-semibold text-bleu hover:border-bleu hover:bg-bleu-clair/40'

/** /aide : liste des équipements (points d'entrée de faq.json). */
export function DepannageAccueil() {
  const { t, i18n } = useTranslation('aide')
  const lang = i18n.language as Lang
  return (
    <Screen header={<Header title={t('title')} />} footer={<TabBar />}>
      <h2 className="text-xl font-semibold text-bleu">{t('intro')}</h2>
      <ul className="grid grid-cols-2 gap-3">
        {faq.entries.map((e) => (
          <li key={e.id}>
            <Link
              to={aideUrl(e.id)}
              className="flex h-full min-h-24 flex-col items-center justify-center gap-2 rounded-lg border border-ligne bg-blanc p-3 text-center font-semibold text-bleu transition-colors hover:border-bleu"
            >
              <span className="flex size-12 items-center justify-center rounded-md bg-surface text-bleu">
                <Icon name={e.icon} className="size-7" />
              </span>
              {tr(e.label, lang)}
            </Link>
          </li>
        ))}
      </ul>
      <Link
        to={`${ROUTES.ecogestes}#aides`}
        className="inline-flex min-h-touch items-center gap-2 font-semibold text-bleu underline"
      >
        <Icon name="euro" className="size-5" />
        {t('seeAids')}
      </Link>
    </Screen>
  )
}

/** /aide/<entrée> : une question par écran, ou la réponse au bout de la branche. */
export function DepannageEntree() {
  const { t, i18n } = useTranslation('aide')
  const lang = i18n.language as Lang
  const { entryId } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const partner = usePartnerPublic()
  const partnerName = partner?.name
  const entry = findEntry(faq, entryId)
  const node = entry ? resolveNode(faq, entry, params.get('n')) : undefined
  // Encadré « pas réglé » ouvert pour ce nœud seulement (il se referme quand on change d'étape)
  const [notSolvedAt, setNotSolvedAt] = useState<string | null>(null)
  const notSolved = !!node && notSolvedAt === node.id

  // Compteur anonyme : chaque nœud affiché (une fois par ouverture de l'app)
  useEffect(() => {
    if (node) logFaqView(node.id, lang)
  }, [node, lang])
  // Nouvelle étape : on remonte en haut de l'écran
  useEffect(() => {
    window.scrollTo?.(0, 0)
  }, [node?.id])

  if (!entry || !node) {
    return (
      <Screen header={<Header title={t('title')} onBack={() => navigate(ROUTES.aide)} />} footer={<TabBar />}>
        <p>{t('notFound')}</p>
        <Link to={ROUTES.aide} className="font-semibold text-bleu underline">
          {t('backToList')}
        </Link>
      </Screen>
    )
  }

  const onNotSolved = () => {
    setNotSolvedAt(node.id)
    logFaqView(notSolvedId(entry.id), lang)
  }

  return (
    <Screen
      header={<Header kicker={t('title')} title={tr(entry.label, lang)} onBack={() => navigate(ROUTES.aide)} />}
      footer={<TabBar />}
    >
      <TopicChips current={entry.id} lang={lang} />
      {node.kind === 'question' ? <QuestionView node={node} lang={lang} /> : <AnswerView node={node} lang={lang} />}

      {node.id !== entry.start && (
        <Link to={aideUrl(entry.id)} className="inline-flex min-h-touch items-center font-semibold text-bleu underline">
          {t('restart')}
        </Link>
      )}
      {notSolved ? (
        <section aria-live="polite" className="space-y-4">
          <div className="space-y-2 rounded-lg border-2 border-bleu bg-blanc p-4">
            <h2 className="text-lg font-semibold text-bleu">{t('showScreen')}</h2>
            <p className="text-gris">{t('equipment')}</p>
            <p className="text-2xl font-semibold text-bleu">{tr(entry.label, lang)}</p>
            {node.kind === 'answer' && (
              <>
                <p className="text-gris">{t('problem')}</p>
                <p className="text-xl font-semibold text-bleu">{tr(node.title, lang)}</p>
              </>
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-bleu">{t('whoCanHelp')}</h2>
            {hasContact(partner) ? (
              <PartnerContact partner={partner} />
            ) : (
              <>
                {partnerName && <p className="font-semibold text-bleu">{partnerName}</p>}
                <p>{t('noContact')}</p>
              </>
            )}
          </div>
          <Link
            to={`${ROUTES.ecogestes}#aides`}
            className="inline-flex min-h-touch items-center font-semibold text-bleu underline"
          >
            {t('seeAids')}
          </Link>
        </section>
      ) : (
        <Button variant="secondary" block onClick={onNotSolved}>
          {t('notSolved')}
        </Button>
      )}
    </Screen>
  )
}

/** Puces des autres équipements, pour changer de sujet sans revenir en arrière. */
function TopicChips({ current, lang }: { current: string; lang: Lang }) {
  const { t } = useTranslation('aide')
  const activeRef = useRef<HTMLAnchorElement>(null)
  // La pastille active est toujours visible dans la rangée (sinon « Rob… » coupé au bord)
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ inline: 'center', block: 'nearest' })
  }, [current])
  return (
    <nav aria-label={t('otherTopic')} className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-2">
        {faq.entries.map((e) => {
          const active = e.id === current
          return (
            <li key={e.id} className="shrink-0">
              <Link
                to={aideUrl(e.id)}
                ref={active ? activeRef : undefined}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-touch items-center gap-2 rounded-md border px-3 font-semibold ${
                  active ? 'border-bleu bg-bleu text-blanc' : 'border-ligne bg-blanc text-bleu'
                }`}
              >
                <Icon name={e.icon} className="size-5" />
                {tr(e.label, lang)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function QuestionView({ node, lang }: { node: FaqQuestionNode; lang: Lang }) {
  return (
    <section aria-labelledby="faq-question" className="space-y-3">
      <h2 id="faq-question" className="text-xl font-semibold text-bleu">
        {tr(node.text, lang)}
      </h2>
      <ul className="space-y-2">
        {node.choices.map((c) => (
          <li key={c.next}>
            <Link to={`?n=${encodeURIComponent(c.next)}`} className={choiceClass}>
              <span>{tr(c.label, lang)}</span>
              <Icon name="go" className="size-5 rtl:-scale-x-100" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function AnswerView({ node, lang }: { node: FaqAnswerNode; lang: Lang }) {
  const body = (
    <>
      <p>{tr(node.text, lang)}</p>
      {node.image && <img src={node.image} alt="" className="mt-3 w-full rounded-md" />}
      {node.link && (
        <a
          href={node.link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-touch items-center font-semibold text-bleu underline"
        >
          {tr(node.link.label, lang)}
        </a>
      )}
    </>
  )
  return (
    <section aria-live="polite">
      {node.level === 'alert' ? (
        <Notice level="alert" title={tr(node.title, lang)}>
          {body}
        </Notice>
      ) : (
        <Card tone="creme">
          <h2 className="mb-1 text-lg font-semibold text-bleu">{tr(node.title, lang)}</h2>
          {body}
        </Card>
      )}
    </section>
  )
}

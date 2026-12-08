// Lot C — questionnaire public (QR n°2, /q et /q/<partenaire>). Voir AGENTS.md.
// Une question par écran, envoi anonyme, une seule réponse par téléphone.
// Textes des questions : tr() retombe sur le français si la traduction manque.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { tr } from '../../lib/i18n'
import { readHeating } from '../../lib/heating'
import { isLang } from '../../lib/languages'
import { usePartnerPublic } from '../../lib/partner'
import { trackEvent } from '../../lib/track'
import { ROUTES } from '../../routes'
import { DEFAULT_LANG, type PublicQuestionnaire } from '../../types/domain'
import { Button, Gauge, Header, Notice, Screen } from '../../ui'
import { fetchQuestionnaire, sendResponse } from './api'
import { QuestionField } from './components/QuestionField'
import {
  buildAnswers,
  canGoNext,
  hasSent,
  hasValue,
  markSent,
  readHousing,
  readPartner,
  toScreens,
  toSubmitError,
  wantsDetail,
  type Values,
} from './logic'

type State =
  | { step: 'loading' }
  | { step: 'loadError' }
  | { step: 'closed' }
  | { step: 'already' }
  | { step: 'asking'; questionnaire: PublicQuestionnaire }
  | { step: 'thanks' }

export default function QuestionnaireRoutes() {
  const { t, i18n } = useTranslation('questionnaire')
  const navigate = useNavigate()
  const lang = isLang(i18n.language) ? i18n.language : DEFAULT_LANG

  const [state, setState] = useState<State>({ step: 'loading' })
  const [index, setIndex] = useState(0)
  const [values, setValues] = useState<Values>({})
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(false)
  const partner = usePartnerPublic()

  const load = useCallback(() => {
    setState({ step: 'loading' })
    fetchQuestionnaire(readPartner())
      .then((questionnaire) => {
        if (!questionnaire) setState({ step: 'closed' })
        else if (hasSent(questionnaire.id)) setState({ step: 'already' })
        else setState({ step: 'asking', questionnaire })
      })
      .catch(() => setState({ step: 'loadError' }))
  }, [])

  useEffect(load, [load])

  // Compteur anonyme : la première question s'affiche (une fois par ouverture de l'app).
  const asking = state.step === 'asking'
  useEffect(() => {
    if (asking) trackEvent('survey_open', { once: true })
  }, [asking])

  // Lecteur d'écran : à chaque nouvelle question, le focus va sur son titre.
  const firstQuestion = useRef(true)
  useEffect(() => {
    if (state.step !== 'asking') return
    if (firstQuestion.current) {
      firstQuestion.current = false
      return
    }
    document.querySelector<HTMLElement>('[data-question-title]')?.focus()
  }, [index, state.step])

  const goHome = () => navigate(ROUTES.kit)
  const header = (onBack: () => void = goHome) => <Header kicker={t('anonymous')} title={t('title')} onBack={onBack} />

  if (state.step !== 'asking') {
    return (
      <Screen header={header()}>
        {state.step === 'loading' && (
          <p role="status" className="py-8 text-center text-gris">
            {t('loading')}
          </p>
        )}
        {state.step === 'loadError' && (
          <>
            <Notice level="info">{t('loadError')}</Notice>
            <Button block onClick={load}>
              {t('retry')}
            </Button>
          </>
        )}
        {state.step === 'closed' && <Notice level="info">{t('closed')}</Notice>}
        {state.step === 'already' && <Notice level="ok">{t('alreadyAnswered')}</Notice>}
        {state.step === 'thanks' && (
          <div role="status" className="space-y-3 py-6 text-center">
            <p aria-hidden className="text-5xl">
              🙂
            </p>
            <h2 className="text-xl font-semibold text-bleu">{t('thanks.title')}</h2>
            <p>{t('thanks.text')}</p>
            {partner && <p className="text-gris">{t('thanks.partner', { partner: partner.name })}</p>}
          </div>
        )}
        {state.step !== 'loading' && state.step !== 'loadError' && (
          <Button block variant="secondary" onClick={goHome}>
            {t('backToKit')}
          </Button>
        )}
      </Screen>
    )
  }

  const { questionnaire } = state
  const questions = questionnaire.questions
  const screens = toScreens(questions)
  const { question, detail } = screens[index]
  const value = values[question.id]
  const showDetail = !!detail && wantsDetail(value)
  const isLast = index === screens.length - 1
  const answered = hasValue(question, value)
  const labelId = `q-${question.id}`

  const previous = () => {
    setSendError(false)
    if (index === 0) goHome()
    else setIndex(index - 1)
  }

  const submit = async () => {
    setSending(true)
    setSendError(false)
    try {
      await sendResponse({
        questionnaireId: questionnaire.id,
        partnerCode: readPartner(),
        lang,
        housing: readHousing(),
        heating: readHeating(),
        answers: buildAnswers(questions, values),
      })
      markSent(questionnaire.id)
      trackEvent('survey_sent')
      setState({ step: 'thanks' })
    } catch (error) {
      if (toSubmitError(error) === 'questionnaire_closed') setState({ step: 'closed' })
      else setSendError(true)
    } finally {
      setSending(false)
    }
  }

  const next = () => {
    if (isLast) void submit()
    else setIndex(index + 1)
  }

  return (
    <Screen
      header={header(previous)}
      footer={
        <div className="sticky bottom-0 space-y-2 border-t border-ligne bg-fond px-4 py-3">
          {sendError && <Notice level="alert">{t('error')}</Notice>}
          <Button block onClick={next} disabled={!canGoNext(question, value) || sending}>
            {isLast ? t('send') : answered ? t('next') : question.required ? t('next') : t('skip')}
          </Button>
        </div>
      }
    >
      <Gauge value={index + 1} max={screens.length} label={t('progress', { n: index + 1, total: screens.length })} />
      <section key={question.id} className="space-y-4">
        <div className="space-y-1">
          <h2 id={labelId} data-question-title className="text-xl font-semibold text-bleu outline-none" tabIndex={-1}>
            {tr(question.label, lang)}
          </h2>
          {!question.required && <p className="text-sm font-semibold text-gris">{t('optional')}</p>}
          {question.help && <p className="text-gris">{tr(question.help, lang)}</p>}
        </div>
        <QuestionField
          question={question}
          value={value}
          lang={lang}
          labelId={labelId}
          onChange={(v) => {
            setSendError(false)
            setValues((prev) => ({ ...prev, [question.id]: v }))
          }}
        />
        {showDetail && detail && (
          <div className="space-y-2">
            <h3 id={`q-${detail.id}`} className="font-semibold text-bleu">
              {tr(detail.label, lang)}
            </h3>
            <QuestionField
              question={detail}
              value={values[detail.id]}
              lang={lang}
              labelId={`q-${detail.id}`}
              onChange={(v) => setValues((prev) => ({ ...prev, [detail.id]: v }))}
            />
          </div>
        )}
      </section>
      {index === 0 && <p className="text-sm text-gris">{t('common:privacy.noAccount')}</p>}
    </Screen>
  )
}

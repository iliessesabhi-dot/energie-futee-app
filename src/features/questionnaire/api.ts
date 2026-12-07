// Lot C — appels aux RPC publiques du questionnaire (contrat du lot 0, voir AGENTS.md).
import { supabase } from '../../lib/supabase'
import type { Json } from '../../types/db'
import type { AnswerInput, HeatingType, HousingSize, Lang, PublicQuestionnaire } from '../../types/domain'
import { parseQuestionnaire } from './logic'

/** Questionnaire publié pour ce partenaire (ou le questionnaire commun). null s'il n'y en a pas. */
export async function fetchQuestionnaire(partnerCode: string | null): Promise<PublicQuestionnaire | null> {
  const { data, error } = await supabase.rpc('get_published_questionnaire', { p_partner_code: partnerCode })
  if (error) throw error
  return parseQuestionnaire(data)
}

/** Envoi anonyme : ni nom, ni téléphone, ni heure. La base ne garde que le jour. */
export async function sendResponse(input: {
  questionnaireId: string
  partnerCode: string | null
  lang: Lang
  housing: HousingSize | null
  heating: HeatingType | null
  answers: AnswerInput[]
}): Promise<string> {
  const { data, error } = await supabase.rpc('submit_response', {
    p_questionnaire_id: input.questionnaireId,
    p_partner_code: input.partnerCode,
    p_lang: input.lang,
    p_housing: input.housing,
    p_heating: input.heating,
    // AnswerInput est du JSON pur (chaînes et tableaux de chaînes)
    p_answers: input.answers as unknown as Json,
  })
  if (error) throw error
  return data
}

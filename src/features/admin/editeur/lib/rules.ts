// Règles de l'éditeur (lot E), sans React ni Supabase : testées dans rules.test.ts.
// La base applique les mêmes règles (trigger protect_answered_question, is_i18n_text, RLS) :
// ici on les vérifie avant l'envoi pour afficher un message clair.
import {
  LANGS,
  type I18nText,
  type Lang,
  type PartnerContact,
  type QuestionOption,
  type QuestionType,
  type StaffMember,
  type StaffRole,
} from '../../../../types/domain'

export const MAX_TEXT_LENGTH = 280

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single: 'Choix unique',
  multiple: 'Choix multiples',
  faces3: 'Trois visages (pas content, moyen, content)',
  text: 'Texte libre',
}

export const needsOptions = (type: QuestionType) => type === 'single' || type === 'multiple'

/** Brouillon d'une question dans le formulaire de l'éditeur. */
export interface QuestionDraft {
  type: QuestionType
  label: Partial<Record<Lang, string>>
  help: Partial<Record<Lang, string>>
  options: { value: string; label: Partial<Record<Lang, string>> }[]
  required: boolean
  max_length: number
}

/**
 * Nettoie un texte multilingue saisi : espaces retirés, langues vides supprimées.
 * Renvoie null si le français manque (le français est obligatoire).
 */
export function cleanI18n(input: Partial<Record<Lang, string>> | null | undefined): I18nText | null {
  if (!input) return null
  const out: Partial<Record<Lang, string>> = {}
  for (const lang of LANGS) {
    const v = input[lang]?.trim()
    if (v) out[lang] = v
  }
  return out.fr ? (out as I18nText) : null
}

/** Valeur technique d'une option à partir de son libellé français : « Très bien ! » → « tres-bien ». */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
}

/** Valeur unique pour une nouvelle option (ajoute -2, -3… si besoin). */
export function uniqueValue(label: string, taken: readonly string[]): string {
  const base = slugify(label) || 'option'
  let value = base
  for (let i = 2; taken.includes(value); i++) value = `${base}-${i}`
  return value
}

export interface DraftCheck {
  errors: string[]
  /** Valeurs prêtes à envoyer en base si errors est vide */
  value?: {
    type: QuestionType
    label: I18nText
    help: I18nText | null
    options: QuestionOption[]
    required: boolean
    max_length: number
  }
}

/**
 * Vérifie un brouillon de question.
 * `locked` : la question a déjà des réponses. Son type ne change pas et ses options ne disparaissent pas.
 */
export function checkDraft(draft: QuestionDraft, locked?: { type: QuestionType; optionValues: string[] }): DraftCheck {
  const errors: string[] = []
  const label = cleanI18n(draft.label)
  if (!label) errors.push('Le texte de la question en français est obligatoire.')
  const longText = [...Object.values(draft.label), ...Object.values(draft.help)].some(
    (v) => (v?.trim().length ?? 0) > MAX_TEXT_LENGTH,
  )
  if (longText) errors.push(`Un texte dépasse ${MAX_TEXT_LENGTH} caractères.`)
  const hasHelp = Object.values(draft.help).some((v) => v?.trim())
  const help = cleanI18n(draft.help)
  if (hasHelp && !help) errors.push("L'aide doit aussi être écrite en français.")

  let options: QuestionOption[] = []
  if (needsOptions(draft.type)) {
    options = []
    draft.options.forEach((o, i) => {
      const optLabel = cleanI18n(o.label)
      if (!optLabel) errors.push(`Réponse ${i + 1} : le texte en français est obligatoire.`)
      else options.push({ value: o.value, label: optLabel })
    })
    if (draft.options.length < 2) errors.push('Il faut au moins 2 réponses possibles.')
    const values = draft.options.map((o) => o.value)
    if (new Set(values).size !== values.length) errors.push('Deux réponses ont la même valeur technique.')
  }

  const maxLength = draft.type === 'text' ? draft.max_length : MAX_TEXT_LENGTH
  if (!Number.isInteger(maxLength) || maxLength < 1 || maxLength > MAX_TEXT_LENGTH)
    errors.push(`La longueur maximale va de 1 à ${MAX_TEXT_LENGTH} caractères.`)

  if (locked) {
    if (draft.type !== locked.type)
      errors.push('Cette question a déjà des réponses : son type ne change pas. Créez une nouvelle question.')
    const kept = new Set(draft.options.map((o) => o.value))
    const removed = locked.optionValues.filter((v) => !kept.has(v))
    if (removed.length)
      errors.push(
        'Cette question a déjà des réponses : on ne retire pas une réponse possible. Créez une nouvelle question.',
      )
  }

  if (errors.length || !label) return { errors }
  return {
    errors,
    value: { type: draft.type, label, help, options, required: draft.required, max_length: maxLength },
  }
}

/** Déplace un élément d'une liste (réordonner les questions). Renvoie une nouvelle liste. */
export function move<T>(list: readonly T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return [...list]
  const copy = [...list]
  const [item] = copy.splice(from, 1)
  copy.splice(to, 0, item)
  return copy
}

/** Nouvelles positions (1, 2, 3…) : seules les questions dont la position change sont renvoyées. */
export function positionChanges(
  ordered: readonly { id: string; position: number }[],
): { id: string; position: number }[] {
  return ordered.map((q, i) => ({ id: q.id, position: i + 1 })).filter((q, i) => ordered[i].position !== q.position)
}

/** Avant publication : au moins une question active. */
export function publishProblems(questions: readonly { active: boolean }[]): string[] {
  if (!questions.some((q) => q.active)) return ['Ajoutez au moins une question active avant de publier.']
  return []
}

// ---------------------------------------------------------------- Partenaires

export const PARTNER_CODE_RE = /^[a-z0-9][a-z0-9-]{1,31}$/

export function checkPartner(name: string, code: string): string[] {
  const errors: string[] = []
  if (!name.trim()) errors.push('Le nom de la structure est obligatoire.')
  if (!PARTNER_CODE_RE.test(code))
    errors.push('Le code : 2 à 32 caractères, minuscules, chiffres et tirets, sans accent ni espace.')
  return errors
}

// ---------------------------------------------------------------- Contact du partenaire

export const PHONE_RE = /^\+?[0-9][0-9 .-]{5,19}$/
export const MAX_PLACE_LENGTH = 200

/** Saisie du contact pour les familles (écran Partenaires). */
export interface PartnerContactForm {
  phone: string
  hours: Partial<Record<Lang, string>>
  place: string
}

/** Vérifie le contact avant l'envoi (la base applique les mêmes règles). Tout est facultatif. */
export function checkPartnerContact(v: PartnerContactForm): string[] {
  const errors: string[] = []
  const phone = v.phone.trim()
  if (phone && !PHONE_RE.test(phone)) errors.push('Numéro de téléphone invalide : chiffres, espaces, points ou tirets.')
  if (v.place.trim().length > MAX_PLACE_LENGTH) errors.push(`Le lieu dépasse ${MAX_PLACE_LENGTH} caractères.`)
  const texts = Object.entries(v.hours).map(([lang, t]) => [lang, t?.trim() ?? ''] as const)
  if (texts.some(([lang, t]) => lang !== 'fr' && t) && !v.hours.fr?.trim())
    errors.push('Les horaires doivent aussi être écrits en français.')
  if (texts.some(([, t]) => t.length > MAX_TEXT_LENGTH))
    errors.push(`Un texte d'horaires dépasse ${MAX_TEXT_LENGTH} caractères.`)
  return errors
}

/** Valeurs à enregistrer : champs vides en null, traductions vides retirées. */
export function toPartnerContact(v: PartnerContactForm): PartnerContact {
  return {
    contact_phone: v.phone.trim() || null,
    contact_hours: cleanI18n(v.hours),
    contact_place: v.place.trim() || null,
  }
}

// ---------------------------------------------------------------- Comptes

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/** Profils qu'un compte peut créer : un admin crée des partenaires, le super-admin crée aussi des admins. */
export function creatableRoles(me: Pick<StaffMember, 'role' | 'is_superadmin'> | null): StaffRole[] {
  if (!me || me.role !== 'association') return []
  return me.is_superadmin ? ['association', 'partner'] : ['partner']
}

/** Peut-on retirer l'accès de ce compte ? Jamais soi-même, ni un super-admin ; un admin seulement par le super-admin. */
export function canRemoveAccess(
  me: Pick<StaffMember, 'user_id' | 'role' | 'is_superadmin'> | null,
  target: Pick<StaffMember, 'user_id' | 'role' | 'is_superadmin'>,
): boolean {
  if (!me || me.role !== 'association' || me.user_id === target.user_id || target.is_superadmin) return false
  return target.role === 'partner' || me.is_superadmin
}

export interface InviteForm {
  email: string
  display_name: string
  role: StaffRole
  partner_id: string
}

export function checkInvite(
  form: InviteForm,
  me: Pick<StaffMember, 'role' | 'is_superadmin'> | null,
): {
  errors: string[]
  value?: { email: string; display_name: string | null; role: StaffRole; partner_id: string | null }
} {
  const errors: string[] = []
  const email = form.email.trim().toLowerCase()
  if (!EMAIL_RE.test(email)) errors.push("L'adresse e-mail n'est pas valide.")
  if (!creatableRoles(me).includes(form.role))
    errors.push('Seul le super-admin peut créer un compte admin association.')
  if (form.role === 'partner' && !form.partner_id) errors.push('Choisissez la structure du compte partenaire.')
  if (errors.length) return { errors }
  return {
    errors,
    value: {
      email,
      display_name: form.display_name.trim() || null,
      role: form.role,
      partner_id: form.role === 'partner' ? form.partner_id : null,
    },
  }
}

/** Message lisible pour une erreur renvoyée par Supabase. */
export function errorMessage(err: { message?: string; code?: string } | null | undefined): string {
  if (!err) return 'Erreur inconnue.'
  const msg = err.message ?? ''
  if (err.code === '23505') return 'Cet élément existe déjà (adresse ou code en double).'
  if (err.code === '42501' || /row-level security/i.test(msg)) return "Vous n'avez pas le droit de faire cette action."
  if (msg.startsWith('question_has_answers'))
    return 'Cette question a déjà des réponses : son sens ne change pas. Créez une nouvelle question.'
  if (err.code === '23503') return 'Impossible : cet élément est utilisé ailleurs (réponses ou questionnaires).'
  return msg || 'Erreur inconnue.'
}

// Types métier partagés par tous les lots. Contrat figé par le lot 0 :
// toute modification passe par une demande au lot 0 (voir AGENTS.md).

// ---------------------------------------------------------------- Langues
export const LANGS = ['fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'fr'
export const RTL_LANGS: readonly Lang[] = ['ar']

/** Texte traduit. Le français est obligatoire, les autres langues retombent sur le français. */
export type I18nText = { fr: string } & Partial<Record<Exclude<Lang, 'fr'>, string>>

// ---------------------------------------------------------------- Logement
export const HOUSING_SIZES = ['t1', 't2_t3', 't4_plus'] as const
export type HousingSize = (typeof HOUSING_SIZES)[number]

/**
 * Chauffage du foyer, choisi à l'accueil (proposition 5) : radiateurs électriques, chaudière chez moi,
 * chauffage de l'immeuble, je ne sais pas. Gardé sur le téléphone, envoyé avec le questionnaire.
 * En chauffage collectif, l'app parle confort et santé, pas facture.
 */
export const HEATING_TYPES = ['electric', 'boiler', 'collective', 'dont_know'] as const
export type HeatingType = (typeof HEATING_TYPES)[number]

// ---------------------------------------------------------------- Équipements du kit
/**
 * Les 7 équipements, dans l'ordre du devis (cahier des charges, écran 2). Sert de clé partout.
 * L'ordre d'affichage est celui du champ `order` (du plus facile au plus long à poser).
 */
export const EQUIPMENT_IDS = [
  'ampoule',
  'coupe-veille',
  'robinet',
  'joint',
  'bas-de-porte',
  'thermometre',
  'sablier',
] as const
export type EquipmentId = (typeof EQUIPMENT_IDS)[number]

export interface Equipment {
  id: EquipmentId
  /** Ordre d'affichage, 1 à 7, du plus facile au plus long à poser (proposition 4) */
  order: number
  /** Durée de pose estimée, en minutes (« Environ 2 min »). Estimation à chronométrer sur un vrai kit. */
  minutes: number
  /** Outils à prévoir ; absent = sans outil */
  tools?: I18nText
  /** Plus facile à deux (joint, bas de porte) : badge « À poser à deux » */
  twoPeople?: boolean
  /**
   * Équipement lié au chauffage (joint, bas de porte, thermomètre). En chauffage collectif, il n'entre pas
   * dans l'économie en euros et `gainCollective` remplace `gain`.
   */
  heating?: boolean
  /** Titre-action court (charte : 10 mots max) */
  title: I18nText
  /** Caractéristiques techniques en une ligne (E27, 4,9 W…) */
  specs: I18nText
  /** Consigne clé ; level 'alert' = consigne de sécurité, affichée en rouge */
  notice: { level: 'info' | 'alert'; text: I18nText }
  /** Exactement 3 étapes FALC */
  steps: [Step, Step, Step]
  /** Gain en une ligne (charte) */
  gain: I18nText
  /** Gain en chauffage collectif : confort et santé plutôt que facture (proposition 5) */
  gainCollective?: I18nText
  /**
   * Deuxième consigne, affichée sous les étapes (box internet, trop froid). `contact` : afficher dessous
   * le contact de la structure qui a remis le kit, s'il est connu.
   */
  extra?: { level: 'info' | 'alert'; text: I18nText; contact?: boolean }
  /**
   * Vidéo de pose sans paroles, 10 à 20 s en boucle (public/video/<id>.mp4). Chargée seulement à la demande,
   * jamais mise en cache hors connexion. Absente tant que la vidéo n'est pas tournée.
   */
  video?: string
  /** Vidéo « comment ça marche » (sans texte ni son), à côté de la vidéo de pose. */
  videoHow?: string
  /** Chemin sous public/, ex. /img/ampoule.webp (remplacé par la photo EQWERGY en janvier) */
  image: string
  imageAlt: I18nText
  /** Nœuds de FAQ liés (ids de faq.json) */
  faqNodeIds: string[]
}

export interface Step {
  text: I18nText
  /** Illustration facultative de l'étape */
  image?: string
}

/** Progression locale « posé chez moi » (stockée sur le téléphone, jamais envoyée) */
export type KitProgress = Partial<Record<EquipmentId, { installed: boolean; at: string }>>

// ---------------------------------------------------------------- Économies (chiffres FICTIFS pour l'instant)
export interface SavingsTable {
  /** true tant que les vrais chiffres ADEME ne sont pas là : l'app affiche « exemple » */
  fictitious: boolean
  source: string
  /** Économie annuelle estimée en euros, par équipement et taille de logement */
  perEquipment: Record<EquipmentId, Record<HousingSize, number>>
}

// ---------------------------------------------------------------- FAQ / dépannage (arbre de boutons)
export type FaqNode = FaqQuestionNode | FaqAnswerNode

interface FaqNodeBase {
  /** Identifiant stable, minuscules : 'robinet.fuite'. Sert au compteur anonyme faq_views. */
  id: string
  /** Équipement concerné, ou absent pour une question générale */
  equipment?: EquipmentId
}

/** Nœud question : l'utilisateur choisit un bouton */
export interface FaqQuestionNode extends FaqNodeBase {
  kind: 'question'
  text: I18nText
  choices: { label: I18nText; next: string }[]
}

/** Nœud réponse : fin de branche */
export interface FaqAnswerNode extends FaqNodeBase {
  kind: 'answer'
  title: I18nText
  text: I18nText
  level?: 'info' | 'alert'
  image?: string
  /** Lien d'aide externe facultatif */
  link?: { label: I18nText; url: string }
}

export interface FaqContent {
  /** Points d'entrée affichés sur l'écran Dépannage */
  entries: { id: string; label: I18nText; icon: string; start: string }[]
  nodes: FaqNode[]
}

// ---------------------------------------------------------------- Écogestes et aides
export interface EcoContent {
  /** Étiquette énergie A à G expliquée simplement */
  energyLabel: { intro: I18nText; classes: { class: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'; text: I18nText }[] }
  /** Les 3 postes les plus énergivores */
  topConsumers: { id: string; icon: string; title: I18nText; tip: I18nText }[]
  /** Aides sociales : Chèque Énergie, FSL, France Rénov' */
  aids: { id: string; title: I18nText; text: I18nText; url: string; phone?: string }[]
  /** Écogestes ; « le geste de la semaine » est choisi parmi eux selon la saison et ce qui est posé */
  tips: EcoTip[]
}

export interface EcoTip {
  id: string
  icon: string
  text: I18nText
  gain?: I18nText
  /** Saison du geste ; absent = toute l'année. Hiver : octobre à avril ; été : mai à septembre. */
  season?: 'winter' | 'summer'
  /** Geste lié à un équipement : proposé comme geste de la semaine seulement une fois l'équipement posé */
  equipment?: EquipmentId
  /** Geste qui suppose de régler soi-même le chauffage : écarté en chauffage collectif */
  heatingControl?: boolean
}

// ---------------------------------------------------------------- Page « Qui sommes-nous » (content/apropos.json)
export interface AboutContent {
  /** Photos réelles seulement (kit, ESAT, remise), jamais de photo du net ni d'image de planète */
  photos: { src: string; alt: I18nText; caption?: I18nText }[]
}

// ---------------------------------------------------------------- Questionnaire (en base)
export type QuestionType = 'single' | 'multiple' | 'faces3' | 'text'
export type QuestionnaireStatus = 'draft' | 'published' | 'closed'
export type Faces3Value = 'bad' | 'neutral' | 'good'

export interface QuestionOption {
  value: string
  label: I18nText
}

export interface Question {
  id: string
  position: number
  type: QuestionType
  label: I18nText
  help?: I18nText | null
  options: QuestionOption[]
  required: boolean
  max_length: number
}

/** Forme renvoyée par la RPC get_published_questionnaire */
export interface PublicQuestionnaire {
  id: string
  title: string
  partner_id: string | null
  questions: Question[]
}

export type AnswerValue = string | string[] | Faces3Value

/** Une entrée de p_answers pour la RPC submit_response */
export interface AnswerInput {
  question_id: string
  value: AnswerValue
}

/** Codes d'erreur levés par submit_response (message de l'erreur Postgres) */
export type SubmitError =
  | 'questionnaire_closed'
  | 'invalid_answers'
  | 'missing_required_answer'
  | 'unknown_question'
  | 'invalid_text'
  | 'invalid_faces3'
  | 'invalid_option'

// ---------------------------------------------------------------- Back-office
/** association : admin de l'association ; partner : structure partenaire (CCAS), accès limité */
export type StaffRole = 'association' | 'partner'

export interface Partner {
  id: string
  code: string
  name: string
  active: boolean
}

/**
 * Contact d'aide d'un partenaire, saisi par l'association (écran Partenaires) et montré aux familles
 * (dépannage « pas réglé », thermomètre, Qui sommes-nous). Un numéro où quelqu'un répond, ou rien.
 */
export interface PartnerContact {
  contact_phone: string | null
  contact_hours: I18nText | null
  contact_place: string | null
}

/** Forme renvoyée par la RPC publique get_partner_public (null si code inconnu ou structure désactivée) */
export interface PartnerPublic {
  name: string
  phone: string | null
  hours: I18nText | null
  place: string | null
}

export interface StaffMember {
  user_id: string
  email: string
  role: StaffRole
  partner_id: string | null
  /** Seul le super-admin crée ou modifie des comptes admin association */
  is_superadmin: boolean
  display_name: string | null
}

/**
 * Compte créé depuis l'écran « Créer un compte » (lot E) par la fonction serveur staff-accounts :
 * mot de passe provisoire transmis par l'admin (aucun e-mail), à changer à la première connexion.
 * Admin association : crée des comptes partenaires. Super-admin : crée aussi des admins association.
 */
export interface StaffInvite {
  email: string
  role: StaffRole
  partner_id: string | null
  is_superadmin: boolean
  display_name: string | null
  accepted_at: string | null
}

/** Seuil d'affichage des chiffres pour un compte partenaire (CCAS) */
export const CCAS_MIN_RESPONSES = 5

/** Forme renvoyée par la RPC partner_stats */
export interface PartnerStats {
  total: number
  below_threshold: boolean
  threshold: number
  by_housing?: Partial<Record<HousingSize | 'unknown', number>>
  /** 'unknown' : chauffage non renseigné (réponses d'avant la proposition 5, ou accueil sauté) */
  by_heating?: Partial<Record<HeatingType | 'unknown', number>>
  by_lang?: Partial<Record<Lang, number>>
  questions?: {
    question_id: string
    type: QuestionType
    label: I18nText
    active: boolean
    answered: number
    /** Nombre de réponses par valeur d'option (textes libres exclus) */
    counts: Record<string, number>
  }[]
}

// ---------------------------------------------------------------- Compteurs de parcours (table app_events)
/**
 * Événements comptés sans identifiant, par partenaire et par jour (proposition 10), via la RPC log_app_event.
 * qr_kit / qr_survey : QR scanné ; fiche_open : fiche ouverte ; installed / uninstalled : « Posé chez moi »
 * coché ou décoché ; survey_open / survey_sent : questionnaire ouvert ou envoyé.
 */
export const APP_EVENTS = [
  'qr_kit',
  'qr_survey',
  'fiche_open',
  'installed',
  'uninstalled',
  'survey_open',
  'survey_sent',
] as const
export type AppEvent = (typeof APP_EVENTS)[number]
/** Événements qui portent un équipement (et seulement eux) */
export const EQUIPMENT_EVENTS: readonly AppEvent[] = ['fiche_open', 'installed', 'uninstalled']

// ---------------------------------------------------------------- Liens et QR codes
/** QR n°1 (kit) : /b/<code partenaire> ; QR n°2 (suivi) : /q/<code partenaire> */
export const QR_KIT_PATH = (partnerCode: string) => `/b/${partnerCode}`
export const QR_SURVEY_PATH = (partnerCode: string) => `/q/${partnerCode}`

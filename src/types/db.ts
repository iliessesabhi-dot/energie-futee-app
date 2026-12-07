// Types de la base Supabase, au format de `supabase gen types typescript`.
// À régénérer après chaque migration : npm run db:types (base locale lancée).
// Écrit à la main pour le lot 0, fidèle à supabase/migrations/ (init, puis 0400 : contact, compteurs, chauffage).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Lang = 'fr' | 'en' | 'ar' | 'tr' | 'sq' | 'de' | 'ro'
type HousingSize = 't1' | 't2_t3' | 't4_plus'
type QuestionType = 'single' | 'multiple' | 'faces3' | 'text'
type QuestionnaireStatus = 'draft' | 'published' | 'closed'
type StaffRole = 'association' | 'partner'
type HeatingType = 'electric' | 'boiler' | 'collective' | 'dont_know'
type AppEventName = 'qr_kit' | 'qr_survey' | 'fiche_open' | 'installed' | 'uninstalled' | 'survey_open' | 'survey_sent'

export interface Database {
  public: {
    Tables: {
      partners: {
        Row: {
          id: string; code: string; name: string; active: boolean; created_at: string
          contact_phone: string | null; contact_hours: Json | null; contact_place: string | null
        }
        Insert: {
          id?: string; code: string; name: string; active?: boolean; created_at?: string
          contact_phone?: string | null; contact_hours?: Json | null; contact_place?: string | null
        }
        Update: {
          id?: string; code?: string; name?: string; active?: boolean; created_at?: string
          contact_phone?: string | null; contact_hours?: Json | null; contact_place?: string | null
        }
        Relationships: []
      }
      staff: {
        Row: {
          user_id: string; email: string; role: StaffRole; partner_id: string | null
          is_superadmin: boolean; display_name: string | null; created_at: string
        }
        Insert: never
        Update: { role?: StaffRole; partner_id?: string | null; is_superadmin?: boolean; display_name?: string | null }
        Relationships: []
      }
      staff_invites: {
        Row: {
          email: string; role: StaffRole; partner_id: string | null; is_superadmin: boolean
          display_name: string | null; invited_by: string | null; created_at: string; accepted_at: string | null
        }
        Insert: {
          email: string; role: StaffRole; partner_id?: string | null; is_superadmin?: boolean
          display_name?: string | null; invited_by?: string | null
        }
        Update: { role?: StaffRole; partner_id?: string | null; is_superadmin?: boolean; display_name?: string | null }
        Relationships: []
      }
      questionnaires: {
        Row: {
          id: string; partner_id: string | null; title: string; status: QuestionnaireStatus
          opens_on: string | null; closes_on: string | null; created_at: string; updated_at: string
        }
        Insert: {
          id?: string; partner_id?: string | null; title: string; status?: QuestionnaireStatus
          opens_on?: string | null; closes_on?: string | null
        }
        Update: {
          id?: string; partner_id?: string | null; title?: string; status?: QuestionnaireStatus
          opens_on?: string | null; closes_on?: string | null
        }
        Relationships: []
      }
      questions: {
        Row: {
          id: string; questionnaire_id: string; position: number; type: QuestionType
          label: Json; help: Json | null; options: Json; required: boolean; active: boolean
          max_length: number; replaces_question_id: string | null; created_at: string; updated_at: string
        }
        Insert: {
          id?: string; questionnaire_id: string; position?: number; type: QuestionType
          label: Json; help?: Json | null; options?: Json; required?: boolean; active?: boolean
          max_length?: number; replaces_question_id?: string | null
        }
        Update: {
          position?: number; type?: QuestionType; label?: Json; help?: Json | null; options?: Json
          required?: boolean; active?: boolean; max_length?: number; replaces_question_id?: string | null
        }
        Relationships: []
      }
      responses: {
        Row: {
          id: string; questionnaire_id: string; partner_id: string | null; lang: Lang; housing: HousingSize | null
          heating: HeatingType | null; submitted_on: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
      answers: {
        Row: { id: number; response_id: string; question_id: string; value: Json }
        Insert: never
        Update: never
        Relationships: []
      }
      faq_views: {
        Row: { id: number; faq_node_id: string; lang: Lang; partner_id: string | null; viewed_on: string }
        Insert: never
        Update: never
        Relationships: []
      }
      app_events: {
        Row: {
          id: number; event: AppEventName; equipment: string | null; lang: Lang
          partner_id: string | null; happened_on: string
        }
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      get_partner_name: { Args: { p_code: string }; Returns: string | null }
      get_partner_public: { Args: { p_code: string }; Returns: Json }
      log_app_event: {
        Args: { p_event: string; p_equipment?: string | null; p_lang?: string; p_partner_code?: string | null }
        Returns: undefined
      }
      get_published_questionnaire: { Args: { p_partner_code?: string | null }; Returns: Json }
      submit_response: {
        Args: {
          p_questionnaire_id: string; p_partner_code: string | null; p_lang: string
          p_housing: HousingSize | null; p_answers: Json; p_heating?: string | null
        }
        Returns: string
      }
      log_faq_view: { Args: { p_node_id: string; p_lang: string; p_partner_code?: string | null }; Returns: undefined }
      partner_stats: { Args: { p_partner_id?: string | null; p_from?: string | null; p_to?: string | null }; Returns: Json }
      keepalive_ping: { Args: Record<string, never>; Returns: string }
      is_association: { Args: Record<string, never>; Returns: boolean }
      my_partner_id: { Args: Record<string, never>; Returns: string | null }
      is_superadmin: { Args: Record<string, never>; Returns: boolean }
    }
    Enums: {
      staff_role: StaffRole
      questionnaire_status: QuestionnaireStatus
      question_type: QuestionType
      housing_size: HousingSize
    }
    CompositeTypes: { [_ in never]: never }
  }
}

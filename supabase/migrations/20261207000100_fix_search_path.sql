-- Conseils de sécurité Supabase : search_path fixe sur toutes les fonctions.
alter function public.is_i18n_text(jsonb) set search_path = '';
alter function public.touch_updated_at() set search_path = '';
alter function public.protect_answered_question() set search_path = '';
comment on table public.keepalive is 'Anti-pause : accès uniquement par la RPC keepalive_ping(), aucune policy voulue.';

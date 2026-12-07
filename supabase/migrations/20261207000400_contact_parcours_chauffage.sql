-- =====================================================================
-- Propositions marketing du 7 déc. 2026 (lot 0)
--  7. Contact du partenaire affiché aux familles (téléphone, horaires, lieu)
-- 10. Compteurs de parcours anonymes (QR, fiches, poses, questionnaire), comme faq_views
--  5. Type de chauffage du foyer, envoyé avec le questionnaire et compté dans le bilan
-- Règle d'or inchangée : aucune donnée personnelle, jour seulement, aucun identifiant.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 7. Contact du partenaire (saisi par l'association dans « Partenaires »)
-- ---------------------------------------------------------------------
alter table public.partners
  add column contact_phone text
    check (contact_phone is null or contact_phone ~ '^\+?[0-9][0-9 .-]{5,19}$'),
  add column contact_hours jsonb
    check (contact_hours is null or public.is_i18n_text(contact_hours)),
  add column contact_place text
    check (contact_place is null or length(trim(contact_place)) between 1 and 200);

-- Public : nom et contact d'un partenaire actif à partir du code du QR. Rien d'autre n'est exposé.
-- Renvoie null pour un code inconnu ou une structure désactivée.
create or replace function public.get_partner_public(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name,
    'phone', p.contact_phone,
    'hours', p.contact_hours,
    'place', p.contact_place
  )
  from public.partners p where p.code = p_code and p.active;
$$;

-- ---------------------------------------------------------------------
-- 10. Compteurs de parcours : un événement = une ligne, sans identifiant
-- ---------------------------------------------------------------------
create table public.app_events (
  id          bigint generated always as identity primary key,
  event       text not null check (event in (
                'qr_kit', 'qr_survey', 'fiche_open', 'installed', 'uninstalled', 'survey_open', 'survey_sent')),
  equipment   text check (equipment is null or equipment in (
                'ampoule', 'coupe-veille', 'robinet', 'joint', 'bas-de-porte', 'thermometre', 'sablier')),
  lang        public.app_lang not null default 'fr',
  partner_id  uuid references public.partners (id) on delete set null,
  happened_on date not null default current_date,
  -- fiche ouverte, posé, retiré : toujours un équipement ; les autres événements : jamais
  constraint equipment_when_needed check ((event in ('fiche_open', 'installed', 'uninstalled')) = (equipment is not null))
);
create index app_events_day_idx on public.app_events (happened_on, event);
create index app_events_partner_idx on public.app_events (partner_id, happened_on);

alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;
-- Association : lecture. Écriture publique seulement par log_app_event().
create policy association_read on public.app_events for select to authenticated using (public.is_association());
grant select on public.app_events to authenticated;

create or replace function public.log_app_event(
  p_event text,
  p_equipment text default null,
  p_lang text default 'fr',
  p_partner_code text default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.app_events (event, equipment, lang, partner_id)
  values (
    p_event,
    p_equipment,
    case when p_lang in ('fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro') then p_lang else 'fr' end,
    (select id from public.partners where code = p_partner_code and active)
  );
end $$;

-- ---------------------------------------------------------------------
-- 5. Chauffage du foyer (choisi à l'accueil, gardé sur le téléphone, envoyé avec le questionnaire)
-- electric : radiateurs électriques ; boiler : chaudière chez moi ;
-- collective : chauffage de l'immeuble ; dont_know : je ne sais pas ; null : pas répondu
-- ---------------------------------------------------------------------
alter table public.responses
  add column heating text check (heating is null or heating in ('electric', 'boiler', 'collective', 'dont_know'));

-- submit_response gagne p_heating (facultatif, en dernier) : les appels sans ce paramètre marchent toujours.
drop function public.submit_response(uuid, text, text, public.housing_size, jsonb);

create function public.submit_response(
  p_questionnaire_id uuid,
  p_partner_code     text,
  p_lang             text,
  p_housing          public.housing_size,
  p_answers          jsonb,
  p_heating          text default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_partner uuid;
  v_response uuid;
  a jsonb;
  q record;
  v jsonb;
  allowed text[];
begin
  if not exists (
    select 1 from public.questionnaires
    where id = p_questionnaire_id and status = 'published'
      and (opens_on is null or opens_on <= current_date)
      and (closes_on is null or closes_on >= current_date)
  ) then
    raise exception 'questionnaire_closed' using errcode = 'P0001';
  end if;

  if p_lang is null or p_lang not in ('fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro') then
    p_lang := 'fr';
  end if;
  -- Valeur inconnue : on garde la réponse, sans le chauffage
  if p_heating is not null and p_heating not in ('electric', 'boiler', 'collective', 'dont_know') then
    p_heating := null;
  end if;

  select id into v_partner from public.partners where code = p_partner_code and active;

  if jsonb_typeof(p_answers) is distinct from 'array' or jsonb_array_length(p_answers) > 50 then
    raise exception 'invalid_answers' using errcode = 'P0001';
  end if;

  -- Questions obligatoires présentes
  if exists (
    select 1 from public.questions x
    where x.questionnaire_id = p_questionnaire_id and x.active and x.required
      and not exists (
        select 1 from jsonb_array_elements(p_answers) e
        where (e ->> 'question_id')::uuid = x.id
      )
  ) then
    raise exception 'missing_required_answer' using errcode = 'P0001';
  end if;

  insert into public.responses (questionnaire_id, partner_id, lang, housing, heating)
  values (p_questionnaire_id, v_partner, p_lang, p_housing, p_heating)
  returning id into v_response;

  for a in select * from jsonb_array_elements(p_answers) loop
    select * into q from public.questions
    where id = (a ->> 'question_id')::uuid and questionnaire_id = p_questionnaire_id and active;
    if not found then
      raise exception 'unknown_question' using errcode = 'P0001';
    end if;
    v := a -> 'value';
    allowed := array(select o ->> 'value' from jsonb_array_elements(q.options) o);

    if q.type = 'text' then
      if jsonb_typeof(v) <> 'string' or length(v #>> '{}') > q.max_length then
        raise exception 'invalid_text' using errcode = 'P0001';
      end if;
      if length(trim(v #>> '{}')) = 0 then continue; end if;
    elsif q.type = 'faces3' then
      if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('bad', 'neutral', 'good') then
        raise exception 'invalid_faces3' using errcode = 'P0001';
      end if;
    elsif q.type = 'single' then
      if jsonb_typeof(v) <> 'string' or not ((v #>> '{}') = any (allowed)) then
        raise exception 'invalid_option' using errcode = 'P0001';
      end if;
    elsif q.type = 'multiple' then
      if jsonb_typeof(v) <> 'array' or exists (
        select 1 from jsonb_array_elements_text(v) t where not (t = any (allowed))
      ) then
        raise exception 'invalid_option' using errcode = 'P0001';
      end if;
    end if;

    insert into public.answers (response_id, question_id, value) values (v_response, q.id, v);
  end loop;

  return v_response;
end $$;

-- partner_stats : même contrat, plus la répartition par chauffage (by_heating, 'unknown' = pas répondu)
create or replace function public.partner_stats(
  p_partner_id uuid default null,
  p_from date default null,
  p_to date default null
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_partner uuid := p_partner_id;
  v_total integer;
  v_min constant integer := 5;
  v_is_assoc boolean := public.is_association();
begin
  if not v_is_assoc then
    v_partner := public.my_partner_id();
    if v_partner is null then
      raise exception 'forbidden' using errcode = '42501';
    end if;
  end if;

  select count(*) into v_total from public.responses r
  where (v_partner is null or r.partner_id = v_partner)
    and (p_from is null or r.submitted_on >= p_from)
    and (p_to is null or r.submitted_on <= p_to);

  if not v_is_assoc and v_total < v_min then
    return jsonb_build_object('total', v_total, 'below_threshold', true, 'threshold', v_min);
  end if;

  return (
    with fr as (
      select r.* from public.responses r
      where (v_partner is null or r.partner_id = v_partner)
        and (p_from is null or r.submitted_on >= p_from)
        and (p_to is null or r.submitted_on <= p_to)
    ), fa as (
      select a.* from public.answers a join fr on fr.id = a.response_id
    ), vals as (
      select fa.question_id, t.val
      from fa
      join public.questions x on x.id = fa.question_id and x.type <> 'text'
      cross join lateral (
        select jsonb_array_elements_text(fa.value) as val where jsonb_typeof(fa.value) = 'array'
        union all
        select fa.value #>> '{}' where jsonb_typeof(fa.value) = 'string'
      ) t
    )
    select jsonb_build_object(
      'total', v_total,
      'below_threshold', false,
      'threshold', v_min,
      'by_housing', coalesce((
        select jsonb_object_agg(h, n) from (
          select coalesce(housing::text, 'unknown') h, count(*) n from fr group by 1) s), '{}'::jsonb),
      'by_heating', coalesce((
        select jsonb_object_agg(h, n) from (
          select coalesce(heating, 'unknown') h, count(*) n from fr group by 1) s), '{}'::jsonb),
      'by_lang', coalesce((
        select jsonb_object_agg(l, n) from (
          select lang l, count(*) n from fr group by 1) s), '{}'::jsonb),
      'questions', coalesce((
        select jsonb_agg(jsonb_build_object(
          'question_id', x.id, 'type', x.type, 'label', x.label, 'active', x.active,
          'answered', (select count(*) from fa where fa.question_id = x.id),
          'counts', coalesce((
            select jsonb_object_agg(v.val, v.n) from (
              select val, count(*) n from vals where vals.question_id = x.id group by val) v
          ), '{}'::jsonb)
        ) order by x.position, x.created_at)
        from public.questions x
        where exists (select 1 from fa where fa.question_id = x.id)
      ), '[]'::jsonb)
    )
  );
end $$;

-- ---------------------------------------------------------------------
-- Droits d'exécution (Supabase donne EXECUTE à tout le monde par défaut sur une nouvelle fonction)
-- ---------------------------------------------------------------------
revoke execute on function public.get_partner_public(text) from public, anon, authenticated;
revoke execute on function public.log_app_event(text, text, text, text) from public, anon, authenticated;
revoke execute on function public.submit_response(uuid, text, text, public.housing_size, jsonb, text) from public, anon, authenticated;
grant execute on function public.get_partner_public(text) to anon, authenticated;
grant execute on function public.log_app_event(text, text, text, text) to anon, authenticated;
grant execute on function public.submit_response(uuid, text, text, public.housing_size, jsonb, text) to anon, authenticated;

-- =====================================================================
-- Énergie Futée : schéma initial (lot 0)
-- Règle d'or : aucune donnée personnelle de bénéficiaire (ni nom, ni
-- téléphone, ni e-mail, ni adresse IP, ni horodatage précis).
-- Toute évolution de ce schéma passe par le lot 0 (voir AGENTS.md).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
-- association : admin de l'association ; partner : structure partenaire (CCAS…), accès limité
create type public.staff_role as enum ('association', 'partner');
create type public.questionnaire_status as enum ('draft', 'published', 'closed');
-- single : choix unique ; multiple : choix multiples ;
-- faces3 : échelle à 3 visages (valeurs bad / neutral / good) ; text : texte libre
create type public.question_type as enum ('single', 'multiple', 'faces3', 'text');
create type public.housing_size as enum ('t1', 't2_t3', 't4_plus');

-- Langues de l'app (cahier des charges V2)
create domain public.app_lang as text
  check (value in ('fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro'));

-- Texte traduit : objet JSON { "fr": "...", "en": "...", ... }, le français est obligatoire
create or replace function public.is_i18n_text(t jsonb)
returns boolean language sql immutable as $$
  select t is not null
     and jsonb_typeof(t) = 'object'
     and coalesce(length(trim(t ->> 'fr')), 0) > 0
     and not exists (
       select 1 from jsonb_object_keys(t) k
       where k not in ('fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro')
     );
$$;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

-- Structures partenaires (CCAS de Mulhouse…). Le code court va dans les QR : /b/<code>
create table public.partners (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[a-z0-9][a-z0-9-]{1,31}$'),
  name        text not null check (length(trim(name)) > 0),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Comptes du back-office. Les bénéficiaires n'ont pas de compte.
-- is_superadmin : le compte du responsable technique, seul à gérer les autres admins association.
create table public.staff (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  role          public.staff_role not null,
  partner_id    uuid references public.partners (id) on delete restrict,
  is_superadmin boolean not null default false,
  display_name  text,
  created_at    timestamptz not null default now(),
  constraint partner_has_partner check (role <> 'partner' or partner_id is not null),
  constraint superadmin_is_association check (not is_superadmin or role = 'association')
);

-- Comptes créés depuis l'écran « Créer un compte » : la ligne staff est créée
-- automatiquement à la première connexion de la personne (lien e-mail).
create table public.staff_invites (
  email         text primary key check (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role          public.staff_role not null,
  partner_id    uuid references public.partners (id) on delete cascade,
  is_superadmin boolean not null default false,
  display_name  text,
  invited_by    uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  accepted_at   timestamptz,
  constraint invite_partner_has_partner check (role <> 'partner' or partner_id is not null),
  constraint invite_superadmin_is_association check (not is_superadmin or role = 'association')
);

-- Questionnaires. partner_id null = valable pour tous les partenaires.
create table public.questionnaires (
  id          uuid primary key default gen_random_uuid(),
  partner_id  uuid references public.partners (id) on delete restrict,
  title       text not null check (length(trim(title)) > 0),
  status      public.questionnaire_status not null default 'draft',
  opens_on    date,
  closes_on   date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint dates_order check (opens_on is null or closes_on is null or opens_on <= closes_on)
);

-- Questions, éditables par l'association.
-- options : [{ "value": "led", "label": { "fr": "Ampoule", ... } }, ...] pour single / multiple
create table public.questions (
  id                   uuid primary key default gen_random_uuid(),
  questionnaire_id     uuid not null references public.questionnaires (id) on delete cascade,
  position             integer not null default 0,
  type                 public.question_type not null,
  label                jsonb not null check (public.is_i18n_text(label)),
  help                 jsonb check (help is null or public.is_i18n_text(help)),
  options              jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  required             boolean not null default false,
  active               boolean not null default true,
  max_length           integer not null default 280 check (max_length between 1 and 280),
  replaces_question_id uuid references public.questions (id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint options_needed check (
    (type in ('single', 'multiple') and jsonb_array_length(options) >= 2)
    or (type in ('faces3', 'text') and jsonb_array_length(options) = 0)
  )
);
create index questions_questionnaire_idx on public.questions (questionnaire_id, position);

-- Une réponse = un questionnaire rempli. Volontairement pauvre : jour seulement, pas d'heure.
create table public.responses (
  id               uuid primary key default gen_random_uuid(),
  questionnaire_id uuid not null references public.questionnaires (id) on delete restrict,
  partner_id       uuid references public.partners (id) on delete restrict,
  lang             public.app_lang not null default 'fr',
  housing          public.housing_size,
  submitted_on     date not null default current_date
);
create index responses_partner_idx on public.responses (partner_id, submitted_on);
create index responses_questionnaire_idx on public.responses (questionnaire_id);

-- Réponse à une question. value : "texte" | "option" | ["opt1","opt2"] | "bad"|"neutral"|"good"
create table public.answers (
  id          bigint generated always as identity primary key,
  response_id uuid not null references public.responses (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  value       jsonb not null,
  unique (response_id, question_id)
);
create index answers_question_idx on public.answers (question_id);

-- Compteur anonyme des questions de FAQ consultées (lot B)
create table public.faq_views (
  id          bigint generated always as identity primary key,
  faq_node_id text not null check (faq_node_id ~ '^[a-z0-9][a-z0-9_.-]{0,63}$'),
  lang        public.app_lang not null default 'fr',
  partner_id  uuid references public.partners (id) on delete set null,
  viewed_on   date not null default current_date
);
create index faq_views_node_idx on public.faq_views (faq_node_id, viewed_on);

-- Table technique pour l'anti-pause Supabase (cron quotidien)
create table public.keepalive (
  id         smallint primary key default 1 check (id = 1),
  touched_at timestamptz not null default now(),
  hits       bigint not null default 0
);
insert into public.keepalive (id) values (1);

-- ---------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger questionnaires_touch before update on public.questionnaires
  for each row execute function public.touch_updated_at();
create trigger questions_touch before update on public.questions
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Garde-fou de l'éditeur : une question qui a des réponses garde son sens.
-- On peut corriger le texte, réordonner, désactiver. On ne change pas le
-- type et on ne retire pas une option déjà utilisée : il faut créer une
-- nouvelle question (replaces_question_id) et désactiver l'ancienne.
-- ---------------------------------------------------------------------
create or replace function public.protect_answered_question()
returns trigger language plpgsql as $$
declare
  removed_values text[];
begin
  if not exists (select 1 from public.answers where question_id = old.id) then
    return new;
  end if;
  if new.type is distinct from old.type then
    raise exception 'question_has_answers: type cannot change'
      using errcode = 'P0001', hint = 'Créer une nouvelle question et désactiver celle-ci.';
  end if;
  if new.questionnaire_id is distinct from old.questionnaire_id then
    raise exception 'question_has_answers: questionnaire cannot change' using errcode = 'P0001';
  end if;
  select array_agg(v) into removed_values
  from (
    select o ->> 'value' as v from jsonb_array_elements(old.options) o
    except
    select o ->> 'value' from jsonb_array_elements(new.options) o
  ) s;
  if removed_values is not null then
    raise exception 'question_has_answers: options cannot be removed (%)', array_to_string(removed_values, ', ')
      using errcode = 'P0001', hint = 'Créer une nouvelle question et désactiver celle-ci.';
  end if;
  return new;
end $$;

create trigger questions_protect before update on public.questions
  for each row execute function public.protect_answered_question();

-- ---------------------------------------------------------------------
-- Fonctions d'aide pour les règles RLS
-- ---------------------------------------------------------------------
create or replace function public.is_association()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = auth.uid() and s.role = 'association'
  );
$$;

create or replace function public.is_superadmin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = auth.uid() and s.is_superadmin
  );
$$;

-- Structure du compte partenaire connecté (null pour un compte association)
create or replace function public.my_partner_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select s.partner_id from public.staff s
  where s.user_id = auth.uid() and s.role = 'partner';
$$;

-- Première connexion : transforme l'invitation en compte back-office.
create or replace function public.accept_staff_invite()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  inv public.staff_invites;
begin
  select * into inv from public.staff_invites
  where email = lower(new.email) and accepted_at is null;
  if found then
    insert into public.staff (user_id, email, role, partner_id, is_superadmin, display_name)
    values (new.id, lower(new.email), inv.role, inv.partner_id, inv.is_superadmin, inv.display_name)
    on conflict (user_id) do nothing;
    update public.staff_invites set accepted_at = now() where email = inv.email;
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.accept_staff_invite();

-- Invitation d'une personne qui a déjà un compte : rattachement immédiat.
create or replace function public.apply_invite_to_existing_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = new.email;
  if uid is not null then
    insert into public.staff (user_id, email, role, partner_id, is_superadmin, display_name)
    values (uid, new.email, new.role, new.partner_id, new.is_superadmin, new.display_name)
    on conflict (user_id) do update set role = excluded.role, partner_id = excluded.partner_id,
      is_superadmin = excluded.is_superadmin, display_name = excluded.display_name;
    new.accepted_at := now();
  end if;
  return new;
end $$;

create trigger staff_invites_apply before insert on public.staff_invites
  for each row execute function public.apply_invite_to_existing_user();

-- ---------------------------------------------------------------------
-- RLS : activée partout. Par défaut tout est fermé.
-- ---------------------------------------------------------------------
alter table public.partners       enable row level security;
alter table public.staff          enable row level security;
alter table public.staff_invites  enable row level security;
alter table public.questionnaires enable row level security;
alter table public.questions      enable row level security;
alter table public.responses      enable row level security;
alter table public.answers        enable row level security;
alter table public.faq_views      enable row level security;
alter table public.keepalive      enable row level security;

-- Association : tout.
create policy association_all on public.partners       for all to authenticated using (public.is_association()) with check (public.is_association());
-- Comptes : un admin association gère les comptes partenaires ; seul le super-admin gère les admins association.
create policy association_read on public.staff for select to authenticated using (public.is_association());
create policy staff_manage on public.staff for all to authenticated
  using (public.is_association() and (role = 'partner' or public.is_superadmin()))
  with check (public.is_association() and ((role = 'partner' and not is_superadmin) or public.is_superadmin()));
create policy invites_read on public.staff_invites for select to authenticated using (public.is_association());
create policy invites_manage on public.staff_invites for all to authenticated
  using (public.is_association() and (role = 'partner' or public.is_superadmin()))
  with check (public.is_association() and ((role = 'partner' and not is_superadmin) or public.is_superadmin()));
create policy association_all on public.questionnaires for all to authenticated using (public.is_association()) with check (public.is_association());
create policy association_all on public.questions      for all to authenticated using (public.is_association()) with check (public.is_association());
create policy association_read on public.responses     for select to authenticated using (public.is_association());
create policy association_delete on public.responses   for delete to authenticated using (public.is_association());
create policy association_read on public.answers       for select to authenticated using (public.is_association());
create policy association_read on public.faq_views     for select to authenticated using (public.is_association());

-- Chaque compte lit sa propre ligne staff (pour connaître son rôle).
create policy staff_self_read on public.staff for select to authenticated using (user_id = auth.uid());

-- Partenaire (CCAS) : lit le nom de sa structure. Les chiffres passent par partner_stats() (agrégés, seuil 5).
create policy partner_own_partner on public.partners for select to authenticated using (id = public.my_partner_id());

-- Public (anon) : lit les questionnaires publiés et leurs questions actives.
-- L'écriture publique passe uniquement par submit_response() et log_faq_view().
create policy public_read_published on public.questionnaires for select to anon, authenticated
  using (status = 'published');
create policy public_read_active on public.questions for select to anon, authenticated
  using (active and exists (
    select 1 from public.questionnaires q where q.id = questionnaire_id and q.status = 'published'
  ));

-- Droits de table (RLS filtre ensuite les lignes)
revoke all on all tables in schema public from anon, authenticated;
grant select on public.questionnaires, public.questions to anon;
grant select, insert, update, delete on public.partners, public.staff, public.staff_invites, public.questionnaires, public.questions to authenticated;
grant select, delete on public.responses to authenticated;
grant select on public.answers, public.faq_views to authenticated;

-- ---------------------------------------------------------------------
-- RPC publiques (anon) : seules portes d'écriture de l'app bénéficiaire
-- ---------------------------------------------------------------------

-- Questionnaire publié pour un partenaire (celui du partenaire, sinon le commun),
-- avec ses questions actives triées. Renvoie null s'il n'y en a pas.
create or replace function public.get_published_questionnaire(p_partner_code text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with p as (
    select id from public.partners where code = p_partner_code and active
  ), q as (
    select qn.* from public.questionnaires qn
    where qn.status = 'published'
      and (qn.opens_on is null or qn.opens_on <= current_date)
      and (qn.closes_on is null or qn.closes_on >= current_date)
      and (qn.partner_id is null or qn.partner_id = (select id from p))
    order by (qn.partner_id is null), qn.updated_at desc
    limit 1
  )
  select jsonb_build_object(
    'id', q.id,
    'title', q.title,
    'partner_id', (select id from p),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'position', x.position, 'type', x.type, 'label', x.label,
        'help', x.help, 'options', x.options, 'required', x.required, 'max_length', x.max_length
      ) order by x.position, x.created_at)
      from public.questions x where x.questionnaire_id = q.id and x.active
    ), '[]'::jsonb)
  ) from q;
$$;

-- Envoi anonyme d'un questionnaire.
-- p_answers : [{ "question_id": "...", "value": ... }, ...]
-- Renvoie l'id de la réponse. Lève une erreur explicite si les données sont invalides.
create or replace function public.submit_response(
  p_questionnaire_id uuid,
  p_partner_code     text,
  p_lang             text,
  p_housing          public.housing_size,
  p_answers          jsonb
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

  insert into public.responses (questionnaire_id, partner_id, lang, housing)
  values (p_questionnaire_id, v_partner, p_lang, p_housing)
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

-- Compteur anonyme de consultation d'une question FAQ.
create or replace function public.log_faq_view(p_node_id text, p_lang text, p_partner_code text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.faq_views (faq_node_id, lang, partner_id)
  values (
    p_node_id,
    case when p_lang in ('fr', 'en', 'ar', 'tr', 'sq', 'de', 'ro') then p_lang else 'fr' end,
    (select id from public.partners where code = p_partner_code and active)
  );
end $$;

-- ---------------------------------------------------------------------
-- Statistiques agrégées (tableau de bord, bilan CCAS)
-- Association : n'importe quel partenaire (ou tous si p_partner_id est null).
-- Partenaire (CCAS) : uniquement le sien, et rien en dessous de 5 réponses.
-- Les textes libres ne sont jamais renvoyés ici.
-- ---------------------------------------------------------------------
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

-- Anti-pause : appelé chaque jour par le cron Vercel (api/keepalive.ts) et la GitHub Action.
create or replace function public.keepalive_ping()
returns timestamptz language sql security definer set search_path = '' as $$
  update public.keepalive set touched_at = now(), hits = hits + 1 where id = 1
  returning touched_at;
$$;

-- Droits d'exécution
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_published_questionnaire(text) to anon, authenticated;
grant execute on function public.submit_response(uuid, text, text, public.housing_size, jsonb) to anon, authenticated;
grant execute on function public.log_faq_view(text, text, text) to anon, authenticated;
grant execute on function public.keepalive_ping() to anon, authenticated;
grant execute on function public.partner_stats(uuid, date, date) to authenticated;
grant execute on function public.is_association() to authenticated;
grant execute on function public.my_partner_id() to authenticated;
grant execute on function public.is_superadmin() to authenticated;
grant execute on function public.is_i18n_text(jsonb) to anon, authenticated;

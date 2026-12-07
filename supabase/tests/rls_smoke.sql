-- Tests des règles d'accès. Lancés par `npm run test:db` (Postgres local) et en CI.
-- Chaque bloc échoue (RAISE) si une règle ne tient pas.
\set ON_ERROR_STOP 1

-- Comptes créés comme en vrai : invitation, puis première connexion (insert dans auth.users)
insert into public.staff_invites (email, role, is_superadmin, display_name) values
  ('super@exemple.org', 'association', true, 'Super-admin'),
  ('asso@exemple.org', 'association', false, 'Admin association');
insert into public.staff_invites (email, role, partner_id, display_name) values
  ('ccas@exemple.org', 'partner', '00000000-0000-4000-a000-000000000001', 'CCAS Mulhouse'),
  ('demo@exemple.org', 'partner', '00000000-0000-4000-a000-000000000002', 'CCAS démo');
insert into auth.users (id, email) values
  ('11111111-1111-4111-8111-111111111111', 'Super@exemple.org'),
  ('22222222-2222-4222-8222-222222222222', 'ccas@exemple.org'),
  ('33333333-3333-4333-8333-333333333333', 'demo@exemple.org'),
  ('44444444-4444-4444-8444-444444444444', 'inconnu@exemple.org'),
  ('55555555-5555-4555-8555-555555555555', 'asso@exemple.org');
do $$
begin
  assert (select count(*) from public.staff) = 4, 'invitations transformées en comptes';
  assert (select is_superadmin from public.staff where user_id = '11111111-1111-4111-8111-111111111111'), 'super-admin';
  assert not exists (select 1 from public.staff where user_id = '44444444-4444-4444-8444-444444444444'), 'pas de compte sans invitation';
  raise notice 'ok  invitations : comptes créés à la première connexion, rien sans invitation';
end $$;

create or replace function pg_temp.must_fail(sql text, label text) returns void language plpgsql as $$
begin
  begin
    execute sql;
  exception when others then
    raise notice 'ok  % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'ÉCHEC : % aurait dû être refusé', label;
end $$;
grant execute on function pg_temp.must_fail(text, text) to anon, authenticated;

-- ---------- Bénéficiaire (anon) ----------
set role anon;
do $$
declare q jsonb := public.get_published_questionnaire('mulhouse');
begin
  assert jsonb_array_length(q -> 'questions') = 4, 'anon : 4 questions publiées';
  assert public.submit_response(
    '00000000-0000-4000-b000-000000000001', 'mulhouse', 'ar', 't1',
    '[{"question_id":"00000000-0000-4000-c000-000000000001","value":["ampoule"]},
      {"question_id":"00000000-0000-4000-c000-000000000002","value":"good"},
      {"question_id":"00000000-0000-4000-c000-000000000003","value":"oui"},
      {"question_id":"00000000-0000-4000-c000-000000000004","value":""}]') is not null, 'anon : envoi valide';
  perform public.log_faq_view('robinet.fuite', 'tr', 'mulhouse');
  assert public.keepalive_ping() is not null, 'anon : keepalive';
  raise notice 'ok  anon : lecture questionnaire, envoi, FAQ, keepalive';
end $$;
select pg_temp.must_fail($$select public.submit_response('00000000-0000-4000-b000-000000000001','mulhouse','fr',null,'[{"question_id":"00000000-0000-4000-c000-000000000001","value":["piscine"]},{"question_id":"00000000-0000-4000-c000-000000000002","value":"good"},{"question_id":"00000000-0000-4000-c000-000000000003","value":"oui"}]')$$, 'anon : option inconnue');
select pg_temp.must_fail($$select public.submit_response('00000000-0000-4000-b000-000000000001','mulhouse','fr',null,'[]')$$, 'anon : question obligatoire manquante');
select pg_temp.must_fail($$select public.submit_response('00000000-0000-4000-b000-000000000001','mulhouse','fr',null,('[{"question_id":"00000000-0000-4000-c000-000000000001","value":["ampoule"]},{"question_id":"00000000-0000-4000-c000-000000000002","value":"good"},{"question_id":"00000000-0000-4000-c000-000000000003","value":"oui"},{"question_id":"00000000-0000-4000-c000-000000000004","value":"' || repeat('x', 281) || '"}]')::jsonb)$$, 'anon : texte > 280 caractères');
select pg_temp.must_fail($$select count(*) from public.responses$$, 'anon : lecture des réponses');
select pg_temp.must_fail($$select count(*) from public.partners$$, 'anon : lecture des partenaires');
select pg_temp.must_fail($$insert into public.responses (questionnaire_id) values ('00000000-0000-4000-b000-000000000001')$$, 'anon : écriture directe');
select pg_temp.must_fail($$select public.partner_stats()$$, 'anon : statistiques');
reset role;

-- ---------- Connecté sans invitation ----------
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-8444-444444444444';
do $$
begin
  assert (select count(*) from public.questionnaires where status = 'draft') = 0, 'inconnu : pas de brouillon';
  assert (select count(*) from public.staff) = 0, 'inconnu : aucun compte visible';
  raise notice 'ok  compte sans invitation : aucun accès';
end $$;
select pg_temp.must_fail($$select public.partner_stats()$$, 'inconnu : statistiques');
reset role;

-- ---------- CCAS Mulhouse ----------
set role authenticated;
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $$
begin
  assert (select count(*) from public.responses) = 0, 'ccas : aucune ligne de réponse';
  assert (select count(*) from public.answers) = 0, 'ccas : aucune ligne de réponse détaillée';
  assert (select string_agg(code, ',') from public.partners) = 'mulhouse', 'ccas : seulement sa structure';
  -- même en demandant un autre partenaire, il reçoit le sien
  assert (public.partner_stats('00000000-0000-4000-a000-000000000002') ->> 'total')::int = 9, 'ccas : stats de sa structure';
  assert not (public.partner_stats() ->> 'below_threshold')::boolean, 'ccas : au-dessus du seuil';
  update public.questions set required = false;
  assert found = false, 'ccas : ne modifie pas les questions';
  raise notice 'ok  ccas : agrégés de sa structure seulement';
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
do $$
begin
  assert (public.partner_stats() ->> 'below_threshold')::boolean, 'ccas démo : sous le seuil de 5';
  assert public.partner_stats() -> 'questions' is null, 'ccas démo : aucun détail sous le seuil';
  raise notice 'ok  ccas : rien sous le seuil de 5';
end $$;
reset role;

-- ---------- Association ----------
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$
begin
  assert (select count(*) from public.responses) = 11, 'asso : toutes les réponses';
  assert (public.partner_stats() ->> 'total')::int = 11, 'asso : stats globales';
  update public.questions set label = label || '{"fr":"Quels équipements utilisez-vous encore ?"}'
    where id = '00000000-0000-4000-c000-000000000001';
  update public.questions set active = false where id = '00000000-0000-4000-c000-000000000004';
  raise notice 'ok  asso : lecture complète, correction de texte, désactivation';
end $$;
select pg_temp.must_fail($$update public.questions set type = 'single' where id = '00000000-0000-4000-c000-000000000002'$$, 'asso : changer le type d''une question répondue');
select pg_temp.must_fail($$update public.questions set options = options - 0 where id = '00000000-0000-4000-c000-000000000001'$$, 'asso : retirer une option utilisée');
select pg_temp.must_fail($$delete from public.questions where id = '00000000-0000-4000-c000-000000000002'$$, 'asso : supprimer une question répondue');
select pg_temp.must_fail($$insert into public.questions (questionnaire_id, type, label) values ('00000000-0000-4000-b000-000000000001', 'text', '{"en":"no french"}')$$, 'asso : question sans français');
reset role;

-- Super-admin : crée un admin association
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
insert into public.staff_invites (email, role) values ('admin2@exemple.org', 'association');
reset role;

-- Admin association (pas super-admin) : crée des comptes partenaires seulement
set role authenticated;
set request.jwt.claim.sub = '55555555-5555-4555-8555-555555555555';
insert into public.staff_invites (email, role, partner_id) values ('nouveau-ccas@exemple.org', 'partner', '00000000-0000-4000-a000-000000000001');
do $$
begin
  assert (select count(*) from public.staff_invites) = 8, 'asso : voit toutes les invitations';
  raise notice 'ok  comptes : super-admin crée un admin, admin crée un partenaire';
end $$;
select pg_temp.must_fail($$insert into public.staff_invites (email, role) values ('admin3@exemple.org', 'association')$$, 'asso simple : créer un admin association');
select pg_temp.must_fail($$insert into public.staff_invites (email, role, partner_id, is_superadmin) values ('x@exemple.org', 'partner', '00000000-0000-4000-a000-000000000001', true)$$, 'asso simple : partenaire super-admin');
update public.staff set is_superadmin = true where user_id = '11111111-1111-4111-8111-111111111111';
do $$ begin assert not found, 'asso simple : ne touche pas au super-admin'; end $$;
select pg_temp.must_fail($$update public.staff set role = 'association' where user_id = '22222222-2222-4222-8222-222222222222'$$, 'asso simple : promouvoir un partenaire en admin');
reset role;

set role anon;
do $$
begin
  assert jsonb_array_length(public.get_published_questionnaire() -> 'questions') = 3, 'anon : question désactivée masquée';
  raise notice 'ok  anon : question désactivée masquée';
end $$;
reset role;


set role anon;
do $$
begin
  assert public.get_partner_name('mulhouse') = 'CCAS de Mulhouse', 'anon : nom du partenaire';
  assert public.get_partner_name('inconnu') is null, 'anon : code inconnu';
  raise notice 'ok  anon : nom du partenaire par son code';
end $$;
reset role;
-- ---------- Mot de passe provisoire ----------
reset role;
set role authenticated;
set request.jwt.claim.sub = '55555555-5555-4555-8555-555555555555';
set request.jwt.claims = '{"app_metadata":{"must_change_password":true}}';
do $$
begin
  assert not public.is_association(), 'mot de passe provisoire : plus admin association';
  assert not public.is_superadmin(), 'mot de passe provisoire : plus super-admin';
  assert (select count(*) from public.staff_invites) = 0, 'mot de passe provisoire : aucune invitation visible';
  assert exists (select 1 from public.staff where user_id = '55555555-5555-4555-8555-555555555555'), 'mot de passe provisoire : lit sa propre ligne';
  raise notice 'ok  mot de passe provisoire : accès back-office fermé jusqu''au changement';
end $$;
select pg_temp.must_fail($$insert into public.staff_invites (email, role, partner_id) values ('z@exemple.org', 'partner', '00000000-0000-4000-a000-000000000001')$$, 'mot de passe provisoire : créer un compte');
set request.jwt.claims = '{"app_metadata":{}}';
do $$ begin assert public.is_association(), 'sans drapeau : admin association'; raise notice 'ok  sans drapeau : accès normal'; end $$;
reset role;
reset request.jwt.claims;

-- Le drapeau tombe quand le mot de passe change ; un reset par l'admin le repose.
update auth.users set raw_app_meta_data = '{"must_change_password": true}', encrypted_password = 'a'
  where id = '55555555-5555-4555-8555-555555555555';
update auth.users set encrypted_password = 'b' where id = '55555555-5555-4555-8555-555555555555';
do $$ begin
  assert not (select raw_app_meta_data ? 'must_change_password' from auth.users where id = '55555555-5555-4555-8555-555555555555'), 'changement de mot de passe : drapeau retiré';
  raise notice 'ok  changement de mot de passe : drapeau retiré';
end $$;
update auth.users set raw_app_meta_data = '{"must_change_password": true}', encrypted_password = 'c' where id = '55555555-5555-4555-8555-555555555555';
update auth.users set raw_app_meta_data = '{"must_change_password": false}' where id = '55555555-5555-4555-8555-555555555555';
update auth.users set raw_app_meta_data = '{"must_change_password": true}', encrypted_password = 'd' where id = '55555555-5555-4555-8555-555555555555';
do $$ begin
  assert (select raw_app_meta_data ->> 'must_change_password' from auth.users where id = '55555555-5555-4555-8555-555555555555') = 'true', 'reset admin : drapeau conservé';
  raise notice 'ok  reset par l''admin : drapeau posé avec le nouveau mot de passe';
end $$;

-- ---------- Contact du partenaire, compteurs de parcours, chauffage (migration 0400) ----------
reset role;
set role anon;
do $$
declare p jsonb := public.get_partner_public('mulhouse');
begin
  assert p ->> 'name' = 'CCAS de Mulhouse', 'anon : nom public du partenaire';
  assert p ->> 'phone' = '03 89 00 00 00', 'anon : téléphone du partenaire';
  assert p -> 'hours' ->> 'fr' like 'Du lundi%', 'anon : horaires du partenaire';
  assert public.get_partner_public('inconnu') is null, 'anon : code inconnu';
  perform public.log_app_event('qr_kit', null, 'ar', 'mulhouse');
  perform public.log_app_event('fiche_open', 'joint', 'tr', 'mulhouse');
  perform public.log_app_event('installed', 'joint', 'xx', null);
  assert public.submit_response(
    '00000000-0000-4000-b000-000000000001', 'mulhouse', 'fr', 't1',
    '[{"question_id":"00000000-0000-4000-c000-000000000001","value":["joint"]},
      {"question_id":"00000000-0000-4000-c000-000000000002","value":"good"},
      {"question_id":"00000000-0000-4000-c000-000000000003","value":"oui"}]', 'collective') is not null,
    'anon : envoi avec le chauffage';
  assert public.submit_response(
    '00000000-0000-4000-b000-000000000001', 'mulhouse', 'fr', 't1',
    '[{"question_id":"00000000-0000-4000-c000-000000000001","value":["joint"]},
      {"question_id":"00000000-0000-4000-c000-000000000002","value":"good"},
      {"question_id":"00000000-0000-4000-c000-000000000003","value":"oui"}]', 'piscine') is not null,
    'anon : chauffage inconnu ignoré';
  raise notice 'ok  anon : contact public, compteurs de parcours, envoi avec chauffage';
end $$;
select pg_temp.must_fail($$select count(*) from public.app_events$$, 'anon : lecture des compteurs');
select pg_temp.must_fail($$insert into public.app_events (event) values ('qr_kit')$$, 'anon : écriture directe des compteurs');
select pg_temp.must_fail($$select public.log_app_event('cookie', null, 'fr', null)$$, 'anon : événement inconnu');
select pg_temp.must_fail($$select public.log_app_event('installed', null, 'fr', null)$$, 'anon : pose sans équipement');
select pg_temp.must_fail($$select public.log_app_event('fiche_open', 'piscine', 'fr', null)$$, 'anon : équipement inconnu');
reset role;

set role authenticated;
set request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
do $$
begin
  assert (select count(*) from public.app_events) = 0, 'ccas : pas de lecture directe des compteurs';
  raise notice 'ok  ccas : compteurs réservés à l''association';
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$
declare s jsonb := public.partner_stats();
begin
  assert (select count(*) from public.app_events) = 3, 'asso : lit les compteurs';
  assert (select lang from public.app_events where event = 'installed') = 'fr', 'asso : langue inconnue ramenée au français';
  assert (select partner_id from public.app_events where event = 'installed') is null, 'asso : sans partenaire';
  assert (s -> 'by_heating' ->> 'collective')::int = 1, 'asso : bilan par chauffage';
  assert (s -> 'by_heating' ->> 'unknown')::int >= 1, 'asso : chauffage non renseigné compté à part';
  update public.partners set contact_phone = '+33 3 89 11 22 33' where code = 'mulhouse';
  raise notice 'ok  asso : compteurs, bilan par chauffage, contact modifiable';
end $$;
select pg_temp.must_fail($$update public.partners set contact_phone = 'appelez-nous' where code = 'mulhouse'$$, 'asso : téléphone invalide');
select pg_temp.must_fail($$update public.partners set contact_hours = '{"en":"9-12"}' where code = 'mulhouse'$$, 'asso : horaires sans français');
reset role;

\echo 'Tous les tests de la base passent.'

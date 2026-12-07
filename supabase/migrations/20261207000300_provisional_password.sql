-- Comptes créés avec un mot de passe provisoire (sans e-mail).
-- La fonction serveur « staff-accounts » (clé service_role) crée le compte avec
-- app_metadata.must_change_password = true. Tant que ce drapeau est dans le jeton de connexion,
-- la base refuse tout accès back-office : la personne doit d'abord choisir son mot de passe.
-- app_metadata ne peut être écrit que par le serveur (jamais par la personne connectée).

create or replace function public.password_change_pending()
returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'must_change_password', '') = 'true';
$$;
grant execute on function public.password_change_pending() to authenticated;

create or replace function public.is_association()
returns boolean language sql stable security definer set search_path = '' as $$
  select not public.password_change_pending() and exists (
    select 1 from public.staff s
    where s.user_id = auth.uid() and s.role = 'association'
  );
$$;

create or replace function public.is_superadmin()
returns boolean language sql stable security definer set search_path = '' as $$
  select not public.password_change_pending() and exists (
    select 1 from public.staff s
    where s.user_id = auth.uid() and s.is_superadmin
  );
$$;

create or replace function public.my_partner_id()
returns uuid language sql stable security definer set search_path = '' as $$
  select s.partner_id from public.staff s
  where s.user_id = auth.uid() and s.role = 'partner' and not public.password_change_pending();
$$;

-- Quand la personne change son mot de passe, le drapeau tombe (le changement passe par GoTrue,
-- qui met à jour encrypted_password). Un reset par l'admin efface d'abord le drapeau (étape 1 de
-- la fonction serveur), puis le repose avec le nouveau mot de passe : l'ancien drapeau est alors faux.
create or replace function public.clear_password_change_flag()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.encrypted_password is distinct from old.encrypted_password
     and coalesce(old.raw_app_meta_data ->> 'must_change_password', '') = 'true'
     and coalesce(new.raw_app_meta_data ->> 'must_change_password', '') = 'true' then
    new.raw_app_meta_data := new.raw_app_meta_data - 'must_change_password';
  end if;
  return new;
end $$;

create trigger on_auth_user_password_changed before update of encrypted_password on auth.users
  for each row execute function public.clear_password_change_flag();

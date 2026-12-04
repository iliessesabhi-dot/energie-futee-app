-- Demande lot A : afficher « Kit remis par : <structure> » sans compte.
-- Renvoie seulement le nom d'un partenaire actif à partir du code du QR (rien d'autre n'est exposé).
create or replace function public.get_partner_name(p_code text)
returns text language sql stable security definer set search_path = '' as $$
  select name from public.partners where code = p_code and active;
$$;
revoke execute on function public.get_partner_name(text) from public;
grant execute on function public.get_partner_name(text) to anon, authenticated;

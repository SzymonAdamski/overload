-- OVERLOAD: usuwanie konta (wymóg Google Play).
-- Wklej w Supabase → SQL Editor → Run. Można uruchomić wielokrotnie.
-- Usuwa użytkownika z auth.users; profil i znajomości znikają kaskadowo (on delete cascade).

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  delete from auth.users where id = me;
end $$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

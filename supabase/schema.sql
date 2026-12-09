-- OVERLOAD – schemat bazy (etap 2: konta + ranking znajomych)
-- Wklej całość w Supabase → SQL Editor → Run. Można uruchomić ponownie (jest idempotentny).

-- ---------- profile ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  friend_code text not null unique,
  weight numeric not null default 75 check (weight between 30 and 250),
  height integer not null default 178 check (height between 120 and 230),
  sex text not null default 'm' check (sex in ('m', 'f')),
  maxes jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- znajomości (zawsze w obie strony) ----------
create table if not exists public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;

-- Profil: czytasz swój i swoich znajomych, zmieniasz tylko swój.
drop policy if exists "profiles read own and friends" on public.profiles;
create policy "profiles read own and friends" on public.profiles for select to authenticated
  using (
    id = auth.uid()
    or exists (select 1 from public.friendships f where f.user_id = auth.uid() and f.friend_id = profiles.id)
  );

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Znajomości: widzisz swoje. Dodawanie i usuwanie tylko przez funkcje niżej.
drop policy if exists "friendships read own" on public.friendships;
create policy "friendships read own" on public.friendships for select to authenticated
  using (user_id = auth.uid());

-- Z aplikacji można zmieniać tylko te kolumny (kod znajomego i id są stałe).
revoke update on public.profiles from authenticated, anon;
grant update (name, weight, height, sex, maxes, updated_at) on public.profiles to authenticated;
revoke insert, delete on public.profiles from authenticated, anon;
revoke insert, update, delete on public.friendships from authenticated, anon;

-- ---------- kod znajomego: OVL-XXXX bez mylących znaków ----------
create or replace function public.new_friend_code() returns text
language plpgsql as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'OVL-';
    for i in 1..4 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where friend_code = code);
  end loop;
  return code;
end $$;

-- Nowe konto → profil z kodem i imieniem z Google.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, friend_code)
  values (
    new.id,
    coalesce(split_part(new.raw_user_meta_data ->> 'full_name', ' ', 1), ''),
    public.new_friend_code()
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Konta założone przed uruchomieniem tego skryptu też dostają profil.
insert into public.profiles (id, name, friend_code)
select u.id, coalesce(split_part(u.raw_user_meta_data ->> 'full_name', ' ', 1), ''), public.new_friend_code()
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- ---------- dodawanie / usuwanie znajomych ----------
create or replace function public.add_friend(code text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  other public.profiles;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select * into other from public.profiles where friend_code = upper(trim(code));
  if other.id is null then raise exception 'code_not_found'; end if;
  if other.id = me then raise exception 'own_code'; end if;
  insert into public.friendships (user_id, friend_id) values (me, other.id), (other.id, me)
    on conflict do nothing;
  return other;
end $$;

create or replace function public.remove_friend(friend uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.friendships
  where (user_id = auth.uid() and friend_id = friend) or (user_id = friend and friend_id = auth.uid());
end $$;

revoke all on function public.add_friend(text) from public, anon;
revoke all on function public.remove_friend(uuid) from public, anon;
grant execute on function public.add_friend(text) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;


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

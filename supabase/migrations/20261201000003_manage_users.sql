-- The "משתמשות" screen: only the owner adds and changes. No deleting: access is removed by switching off.
--   owners: allowed_users.
--   representatives: school_emails (an email registered on a school), now with is_active too.
begin;

-- allowed_users: the owner adds and changes
grant select, insert, update on public.allowed_users to authenticated;
drop policy if exists "owner add allowed_users" on public.allowed_users;
create policy "owner add allowed_users" on public.allowed_users
  for insert to authenticated with check ((select public.is_owner()));
drop policy if exists "owner change allowed_users" on public.allowed_users;
create policy "owner change allowed_users" on public.allowed_users
  for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));

-- guard: email always lowercase, and at least one active owner always stays
create or replace function public.allowed_users_guard() returns trigger
  language plpgsql security definer set search_path = public as $$
begin
  new.email := lower(trim(new.email));
  if tg_op = 'UPDATE' and old.role = 'owner' and old.is_active
     and (new.role is distinct from 'owner' or not new.is_active)
     and not exists (select 1 from public.allowed_users where role = 'owner' and is_active and id <> old.id) then
    raise exception 'last_owner' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public.allowed_users_guard() from public, anon, authenticated;
drop trigger if exists allowed_users_guard on public.allowed_users;
create trigger allowed_users_guard before insert or update on public.allowed_users
  for each row execute function public.allowed_users_guard();

-- representatives: switched off instead of deleted
alter table public.school_emails add column if not exists is_active boolean not null default true;

create or replace function public.my_school_id() returns bigint
  language sql stable security definer set search_path = public as $$
  select e.school_id from public.school_emails e
  where lower(e.email) = public.jwt_email() and e.is_active
  order by e.id limit 1;
$$;

commit;

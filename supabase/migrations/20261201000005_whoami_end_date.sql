-- The representative's screens show when the subscription ends ("המנוי מסתיים ב־…", "המנוי הסתיים ב־…").
-- whoami() now returns school_end too. Still only her own school, and only the name and dates.
begin;

drop function if exists public.whoami();
create function public.whoami()
returns table (role text, full_name text, school_id bigint, school_name text, school_valid boolean, school_end date)
  language sql stable security definer set search_path = public as $$
  select 'owner', u.full_name, null::bigint, null::text, null::boolean, null::date
    from public.allowed_users u
   where lower(u.email) = public.jwt_email() and u.is_active and u.role = 'owner'
  union all
  select 'rep', null, s.id, s.name, public.school_is_valid(s.id), s.end_date
    from public.schools s
   where s.id = public.my_school_id() and not public.is_owner()
  limit 1;
$$;
revoke all on function public.whoami() from public, anon;
grant execute on function public.whoami() to authenticated, service_role;

commit;

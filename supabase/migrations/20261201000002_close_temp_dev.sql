-- Closing the temporary access: rules by "מי רואה ומשנה מה" (system-plan.md, part 7).
-- Sent only after the screens were checked in production with the owner's account.
--   schools, school_emails: only the owner, all actions.
--   contents (and its files): the owner, all actions. A representative reads only active content,
--                             and only while her school's subscription is valid.
--   leads: the owner reads, changes, deletes. Anyone may add (the home page form: leads_insert_public, unchanged).
--   parashot: read by anyone (parashot_read, unchanged).
begin;

-- 1. the temporary access goes
drop policy if exists temp_dev_schools       on public.schools;
drop policy if exists temp_dev_school_emails on public.school_emails;
drop policy if exists temp_dev_contents      on public.contents;
drop policy if exists temp_dev_leads         on public.leads;
drop policy if exists temp_dev_contents_files on storage.objects;

-- 2. table privileges, from a clean, known state. The backup (service_role): everything.
revoke all on public.schools, public.school_emails, public.contents, public.leads from anon, authenticated;
grant select, insert, update, delete on public.schools, public.school_emails, public.contents to authenticated;
grant select, update, delete on public.leads to authenticated;
grant insert on public.leads to anon, authenticated;
grant all on public.schools, public.school_emails, public.contents, public.leads, public.allowed_users to service_role;

-- 3. rules
drop policy if exists "owner all schools" on public.schools;
create policy "owner all schools" on public.schools for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy if exists "owner all school_emails" on public.school_emails;
create policy "owner all school_emails" on public.school_emails for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

drop policy if exists "owner all contents" on public.contents;
create policy "owner all contents" on public.contents for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "rep read contents" on public.contents;
create policy "rep read contents" on public.contents for select to authenticated
  using (is_active and (select public.school_is_valid(public.my_school_id())));

drop policy if exists "owner read leads" on public.leads;
create policy "owner read leads" on public.leads for select to authenticated using ((select public.is_owner()));
drop policy if exists "owner change leads" on public.leads;
create policy "owner change leads" on public.leads for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
drop policy if exists "owner delete leads" on public.leads;
create policy "owner delete leads" on public.leads for delete to authenticated using ((select public.is_owner()));

-- files in the private bucket: the owner uploads and reads; a representative reads only the file of an active content,
-- while her subscription is valid. Nobody without signing in.
drop policy if exists "owner all content files" on storage.objects;
create policy "owner all content files" on storage.objects for all to authenticated
  using (bucket_id = 'contents' and (select public.is_owner()))
  with check (bucket_id = 'contents' and (select public.is_owner()));
drop policy if exists "rep read content files" on storage.objects;
create policy "rep read content files" on storage.objects for select to authenticated
  using (bucket_id = 'contents'
         and (select public.school_is_valid(public.my_school_id()))
         and exists (select 1 from public.contents c where c.file_path = storage.objects.name and c.is_active));

-- 4. before saving: the owner still sees her row and the schools. If not, nothing in this file is saved.
do $guard$
declare v_owner text; v_msg text;
begin
  select lower(email) into v_owner from public.allowed_users
   where role = 'owner' and is_active order by id limit 1;
  if v_owner is null then
    raise exception 'lockout-guard: אין ברשימה שורה פעילה של בעלת העסק';
  end if;
  begin
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', jsonb_build_object(
      'sub', md5(v_owner)::uuid, 'role', 'authenticated', 'email', v_owner)::text, true);
    if not public.has_role('owner') then
      raise exception 'lockout-guard: בעלת העסק לא תזוהה';
    end if;
    if not exists (select 1 from public.schools) then
      raise exception 'lockout-guard: בעלת העסק לא תראה את בתי הספר';
    end if;
    raise exception 'undo';
  exception when others then
    get stacked diagnostics v_msg = message_text;
    if v_msg <> 'undo' then raise exception '%', v_msg; end if;
  end;
end $guard$;

commit;

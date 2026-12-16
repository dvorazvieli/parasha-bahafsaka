-- קבצים ב-R2: טבלת הקבצים, וסכום הנפח לחסימה לפני 10GB.
-- תבנית. Claude ממלא את מה שבסוגריים המשולשים לפי "מה שומרים איפה.md" והתכנון,
-- שומר ב-supabase/migrations/<YYYYMMDDHHMMSS>_contents_files.sql, ושולח בדיוק כמו שהוא.
--
--   <parent>     הטבלה שהקבצים שייכים לה, למשל clients
--   content_id  העמודה בטבלת הקבצים, למשל client_id
--   bigint    הסוג של המזהה בטבלה <parent> (bigint או uuid)
--   (select public.is_allowed())   מי רואה קבצים. בדרך כלל כל מי שברשימה: (select public.is_allowed())
--                ויש תפקיד שלא רואה קבצים בכלל? רק התפקידים שרואים, למשל
--                ((select public.has_role('owner')) or (select public.has_role('assistant')))
--
-- ההבדל מ-Supabase Storage: כאן הדפדפן לא כותב לטבלה בכלל. הוא רק קורא.
-- כל כתיבה עוברת בפונקציות בשרת (files-upload-url, files-finalize, files-delete), שבודקות
-- קודם מי מבקשת, ורק אז כותבות. כך אי אפשר ליצור שורה שמצביעה על קובץ של מישהי אחרת,
-- ואי אפשר למחוק שורה ולהשאיר ב-R2 קובץ שאף אחד לא יודע עליו.
--
-- מי רואה קובץ: (select public.is_allowed()), וגם רואה את השורה של <parent> שהקובץ שייך לה.
-- מי מעלה ומי מוחקת: נקבע בפונקציות, לפי files-config.ts.
begin;

-- 1. טבלת הקבצים -----------------------------------------------------------------
create table if not exists public.contents_files (
  id            uuid primary key default gen_random_uuid(),
  content_id   bigint not null references public.contents(id) on delete restrict,
  storage_key   text not null unique,         -- <parent>/<מזהה השורה>/<מזהה הקובץ>.<סיומת>
  original_name text not null,
  mime_type     text not null,
  byte_size     bigint not null check (byte_size > 0),
  uploaded_by   uuid,
  created_at    timestamptz not null default now(),
  -- ריק עד שהקובץ באמת הגיע ל-R2. הפונקציה files-finalize ממלאת אותו, עם הגודל האמיתי.
  finalized_at  timestamptz,
  constraint contents_files_key_in_folder
    check (starts_with(storage_key, 'contents/' || content_id::text || '/'))
);
create index if not exists contents_files_content_id_idx on public.contents_files (content_id);
alter table public.contents_files enable row level security;

revoke all on public.contents_files from anon, authenticated;
grant select on public.contents_files to authenticated;
grant all on public.contents_files to service_role;

drop policy if exists "allowed read contents_files" on public.contents_files;
create policy "allowed read contents_files" on public.contents_files
  for select to authenticated
  using (
    ((select public.is_allowed()))
    and exists (select 1 from public.contents p where p.id = contents_files.content_id)
  );

-- 2. כמה נפח תופסים כל הקבצים ב-R2 -------------------------------------------------
-- הפונקציה files-upload-url חוסמת העלאה שתעבור את הגבול שבחרה (files_limit_r2_bytes ב-system_settings).
-- טבלת קבצים חדשה ב-R2? מוסיפים אותה כאן בשורת union all, ושולחים שוב.
create or replace function public.files_total_bytes()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(byte_size), 0)::bigint from (
    select byte_size from public.contents_files
    -- union all select byte_size from public.<other>_files
  ) all_files;
$$;
revoke all on function public.files_total_bytes() from public, anon, authenticated;
grant execute on function public.files_total_bytes() to service_role;

commit;

-- בדיקה (Claude מריץ אחרי השליחה):
--   select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'contents_files';  -- רק SELECT
--   select has_table_privilege('authenticated', 'public.contents_files', 'INSERT');  -- false
--   select has_function_privilege('authenticated', 'public.files_total_bytes()', 'EXECUTE');  -- false
--   select public.files_total_bytes();  -- מספר

-- ============================================================================
-- יומן השגיאות: גם בלי כניסה (דף הבית ציבורי)
-- ============================================================================
-- הוחלט 15.12.2026: שגיאה בדף הבית (למשל טופס "יצירת קשר" שנכשל) נשמרת גם כשלא
-- יודעים למי היא קרתה. לפי ההערה בקובץ error_log: מרחיבים רק את ההוספה ל-anon.
-- anon לא רואה, לא משנה ולא מוחקת שום שורה.
--
-- כדי שזה לא ייהפך לפתח לזבל: בלי כניסה אי אפשר לטעון שם או מזהה של משתמשת,
-- והאורכים מוגבלים לאלה ש-logError() עצמו שולח (log-error.ts).
-- ============================================================================

begin;

grant insert on public.error_log to anon;

drop policy if exists "visitors can insert errors" on public.error_log;
create policy "visitors can insert errors"
  on public.error_log for insert to anon
  with check (
        user_id is null
    and user_name_snapshot is null
    and level in ('error', 'warning')
    and length(source) <= 200
    and length(error_message) <= 4000
    and coalesce(length(error_type), 0) <= 200
    and coalesce(length(stack_trace), 0) <= 8000
    and coalesce(length(url), 0) <= 1000
    and coalesce(length(user_agent), 0) <= 500
    and coalesce(length(context::text), 0) <= 8000
  );

commit;

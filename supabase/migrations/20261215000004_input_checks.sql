-- Input checks in the database (P-06): the same rules as app/src/lib/validation.ts,
-- so a request that skips the screens is stopped too. All existing rows were checked first (15.12.2026).
-- Phone: 9-10 digits starting with 0, dashes and spaces allowed. Email: something@something.something.

alter table public.schools
  add constraint schools_name_ok    check (btrim(name) <> '' and length(name) <= 120),
  add constraint schools_city_ok    check (btrim(city) <> '' and length(city) <= 60),
  add constraint schools_contact_ok check (btrim(contact_name) <> '' and length(contact_name) <= 80),
  add constraint schools_phone_ok   check (regexp_replace(phone, '[\s-]', '', 'g') ~ '^0[0-9]{8,9}$'),
  add constraint schools_notes_ok   check (length(notes) <= 1000);

alter table public.leads
  add constraint leads_name_ok    check (btrim(full_name) <> '' and length(full_name) <= 80),
  add constraint leads_school_ok  check (btrim(school_name) <> '' and length(school_name) <= 120),
  add constraint leads_phone_ok   check (regexp_replace(phone, '[\s-]', '', 'g') ~ '^0[0-9]{8,9}$'),
  add constraint leads_email_ok   check (email = lower(email) and length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  add constraint leads_message_ok check (length(message) <= 2000);

alter table public.school_emails
  add constraint school_emails_format_ok check (length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  add constraint school_emails_label_ok  check (length(label) <= 80);

alter table public.allowed_users
  add constraint allowed_users_email_ok check (email = lower(email) and length(email) <= 254 and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  add constraint allowed_users_name_ok  check (length(coalesce(full_name, '')) <= 80);

alter table public.contents
  add constraint contents_desc_ok check (length(description) <= 200);

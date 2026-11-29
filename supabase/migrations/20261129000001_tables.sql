-- The tables from tables-plan.md.
-- Status of a school (trial / active / ended) is not stored: it is computed from the dates.
-- Which parasha is this week is not stored either: the system computes it from the Hebrew calendar.

create table public.schools (
  id           bigint generated always as identity primary key,
  name         text not null,
  city         text not null default '',
  contact_name text not null default '',
  phone        text not null default '',
  start_date   date not null default current_date,
  end_date     date not null,
  is_trial     boolean not null default false,
  notes        text not null default '',
  created_at   timestamptz not null default now(),
  constraint schools_dates check (end_date >= start_date)
);

create table public.school_emails (
  id         bigint generated always as identity primary key,
  school_id  bigint not null references public.schools(id) on delete cascade,
  email      text not null unique check (email = lower(email) and email like '%_@_%._%'),
  label      text not null default '',
  created_at timestamptz not null default now()
);
create index school_emails_school_idx on public.school_emails(school_id);

-- a fixed list: the 54 parashot (festivals come later). id = the order in the year.
create table public.parashot (
  id          smallint primary key,
  name        text not null unique,
  book        text not null check (book in ('בראשית','שמות','ויקרא','במדבר','דברים','מועדים')),
  joined_with smallint references public.parashot(id)  -- e.g. ויקהל is joined with פקודי
);

create table public.contents (
  id          bigint generated always as identity primary key,
  parasha_id  smallint not null references public.parashot(id),
  kind        text not null check (kind in ('video','image')),
  file_path   text,                       -- path in the private storage bucket (empty for dummy rows)
  description text not null default '',
  duration    text not null default '',   -- e.g. 3:05, only for video
  uploaded_at timestamptz not null default now(),
  is_active   boolean not null default true
);
-- at most one active content per parasha. Replacing marks the old one inactive, so it can come back.
create unique index contents_one_active on public.contents(parasha_id) where is_active;

create table public.leads (
  id          bigint generated always as identity primary key,
  full_name   text not null,
  school_name text not null,
  phone       text not null,
  email       text not null,
  message     text not null default '',
  status      text not null default 'new' check (status in ('new','back','closed')),
  school_id   bigint references public.schools(id) on delete set null,  -- set when the lead became a school
  created_at  timestamptz not null default now()
);

create table public.admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

-- Row Level Security on everything: nothing is open unless a policy says so.
alter table public.schools       enable row level security;
alter table public.school_emails enable row level security;
alter table public.parashot      enable row level security;
alter table public.contents      enable row level security;
alter table public.leads         enable row level security;
alter table public.admins        enable row level security;

-- The fixed list of parashot may be read by anyone.
create policy parashot_read on public.parashot for select using (true);

-- A visitor on the home page may only add a lead (and never read leads).
create policy leads_insert_public on public.leads for insert to anon, authenticated with check (status = 'new');

-- TEMPORARY, dummy-data stage only (until login and permissions, meeting 5):
-- the screens may read and change the dummy data without logging in.
-- Every policy named temp_dev_* is dropped when permissions are built. admins stays closed.
create policy temp_dev_schools       on public.schools       for all to anon, authenticated using (true) with check (true);
create policy temp_dev_school_emails on public.school_emails for all to anon, authenticated using (true) with check (true);
create policy temp_dev_contents      on public.contents      for all to anon, authenticated using (true) with check (true);
create policy temp_dev_leads         on public.leads         for all to anon, authenticated using (true) with check (true);

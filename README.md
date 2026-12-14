# Parasha Bahafsaka – Weekly Content Platform for Schools

A subscription platform for a small business that produces a short weekly video about the Torah portion. Schools subscribe, and during the break they screen that week's content on the classroom screens.

The system knows by itself which portion is read each week, shows each school only that week's content, and only while its subscription is valid.

**Live site:** https://parasha-bahafsaka.vercel.app

> **Status:** in active development. The public home page and the management screens are live; this version runs on demo data only. See [Status](#status).

![Home page](docs/screenshots/home-live.png)

## What it does

| Who | What they can do |
|---|---|
| Business owner | Uploads content once, manages schools, subscriptions and authorized emails, handles sign-up requests |
| School representative | Signs in with Google and screens this week's content in full screen, with the school's name in the corner |
| School principal (visitor) | Reads the public home page and leaves contact details |

## Highlights

- **Role-based access, enforced in the database.** Every table is protected by PostgreSQL Row Level Security policies, so permissions are checked on the server and not only in the UI. A representative can read only her own school's content for the current week, and only while the subscription is active.
- **Google sign-in.** Only emails that the owner authorized can enter.
- **Automatic weekly schedule.** The weekly Torah portion is calculated from the Hebrew calendar (`@hebcal/core`) and stored in a schedule table up to 2031. A nightly job keeps it two years ahead.
- **Protected media.** Videos are kept in a private storage bucket and served through short-lived signed URLs.
- **Nightly encrypted backups.** A GitHub Actions workflow exports all tables (Excel and SQL), encrypts them and saves them to Google Drive, keeping 14 days back.
- **Continuous deployment.** Every merge to `main` deploys to Vercel automatically, and every pull request gets its own preview URL.
- **Accessibility.** Accessibility menu, skip-to-content link and an accessibility statement, built to the Israeli standard (IS 5568, level AA). Light and dark modes.

## Screens

Management screens, shown with demo data:

| Schools and subscriptions | School card |
|---|---|
| ![Schools](docs/screenshots/schools.png) | ![School card](docs/screenshots/school-card.png) |

| Weekly content management | Leads from the home page |
|---|---|
| ![Contents](docs/screenshots/contents.png) | ![Leads](docs/screenshots/leads.png) |

What a school representative sees:

![This week's content](docs/screenshots/weekly-rep.png)

## Tech stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Supabase (PostgreSQL, Row Level Security, SQL functions, Storage, Auth)
- **Infrastructure:** Vercel, GitHub Actions
- **Development:** built with AI-assisted development (Claude Code), from planning documents through code and QA

## Process

The project started with written planning before any code: the business needs, the users, the [database tables](tables-plan.md), a clickable [specification of every screen](screens-spec.html) and a [test table](test-table.md). Each feature was then built in its own branch and pull request, and checked against the plan.

## Status

**Done:** public home page, Google sign-in and permissions, schools and subscriptions, leads, content management by weekly portion, the representative's weekly screen and full-screen playback, backups, accessibility, legal pages.

**Next:** approval from the content filters used by the schools, so videos can play on school networks; then launch with real schools.

## Running locally

```bash
cd app
npm install
npm run dev
```

Requires `app/.env.local` with the variables listed in `app/.env.example`.

Development notes in Hebrew: [README.he.md](README.he.md).

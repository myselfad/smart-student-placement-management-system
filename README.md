# SSPMS: Smart Student Placement Management System

A web portal for running college placements. The placement cell publishes drives, students see which ones they qualify for and apply, and both sides follow each application from first click to offer.

[![CI](https://github.com/myselfad/smart-student-placement-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/myselfad/smart-student-placement-management-system/actions/workflows/ci.yml)

![Admin dashboard](docs/screenshots/dashboard.jpg)

| Student opportunities | Application progress, dark theme |
|---|---|
| ![Opportunities](docs/screenshots/opportunities.jpg) | ![Applications](docs/screenshots/applications-dark.jpg) |

*Screenshots use made-up demo data.*

## What it does

**Students**
- Build a profile with CGPA, branch, skills and resume, and see how complete it is
- Search and filter drives, with an *Eligible* or *Not eligible* label on each
- See exactly which rule they miss when they do not qualify
- Follow each application through six stages, with its full history
- Get notified about new drives, status changes and announcements

**Placement cell**
- Create drives with rules for CGPA, branch, backlogs, graduation year and skills
- Save drafts, then open, close or archive a drive
- Review applicants and move them between stages
- Send announcements to everyone, or to one branch or graduation year
- Export students, applications and applicants to CSV
- See the placement rate, application pipeline and results by branch

**Everyone:** light and dark themes, phone layout, and password change.

### Roles

| | Student | Editor | Admin | Super admin |
|---|:-:|:-:|:-:|:-:|
| Apply to drives | ✓ | | | |
| Create drives, send announcements, view students | | ✓ | ✓ | ✓ |
| Change an application's stage, add companies, see analytics | | | ✓ | ✓ |
| Add staff accounts | | | | ✓ |

## How it is built

```mermaid
flowchart LR
  W["Web app<br/>React, Vite, Tailwind"] -->|REST + JWT| A["API<br/>Express, TypeScript"]
  A --> P[("PostgreSQL<br/>via Prisma")]
  A --> S["Resume storage<br/>Supabase or local disk"]
  T["shared-types<br/>Zod schemas"] -.-> W
  T -.-> A
```

```text
apps/
  api/                  Express API
    prisma/             database schema, migrations, demo data
    src/modules/        one folder per feature: routes, controller, service
    src/middleware/     login, roles, validation, uploads, errors
    tests/              API tests against a real database
  web/                  React app
    src/features/       pages, grouped by feature
    src/components/     shared interface parts
    src/layouts/        sidebar, header and login layouts
    src/lib/            status labels, dates, CSV export
packages/
  shared-types/         validation rules and types for the API and web app
docs/                   deployment guide, screenshots
```

Some choices worth knowing:

- **The server decides eligibility.** The [rules engine](apps/api/src/modules/eligibility/eligibility.engine.ts) runs again when a student applies, so the browser cannot skip a rule.
- **Every stage change is recorded** in the same database transaction as the change itself and the student's notification.
- **A student can apply to a drive only once.** The database enforces it, even if two clicks arrive together.

## Run it locally

You need Node.js 24 and PostgreSQL 15, or Docker for the database.

```bash
git clone https://github.com/myselfad/smart-student-placement-management-system.git
cd smart-student-placement-management-system
npm install
docker compose up -d
cp .env.example apps/api/.env
```

In `apps/api/.env`, set `JWT_SECRET` to a long random value and point `DATABASE_URL` at your database. For the Docker one, that is `postgresql://postgres:password@localhost:5432/sspms`. Then:

```bash
cd apps/api
npx prisma migrate deploy
npm run db:seed
cd ../..
npm run dev
```

Open <http://localhost:5173>. The seed adds 20 students, 7 companies and 8 drives. The demo accounts are `admin@sspms.edu`, `editor@sspms.edu` and `aarav.sharma@sspms.edu`, and their local passwords are at the top of `main()` in [`seed.ts`](apps/api/prisma/seed.ts).

> Those demo passwords are public. Set your own before seeding a real site, as the [deployment guide](docs/DEPLOYMENT.md) explains.

## Tests

```bash
npm test
```

This covers the eligibility rules, CSV export and deadlines. The API tests also check permissions, applying, status changes and passwords. They need an empty, migrated database in `TEST_DATABASE_URL` and are skipped without one. GitHub Actions runs everything on each push.

## Deployment

The project is set up for Vercel (web app), Render (API) and Supabase (database and resumes). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Not built yet

- Password reset by email
- Interview scheduling
- Editing a drive after it is created
- Editing projects, certificates and work experience (the database already has tables for them)

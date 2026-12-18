# OPENLEARN

**Learn by building. Education without barriers.**

OPENLEARN is a project-based learning platform. A learner picks a real project, and each
concept arrives at the moment the project needs it. Progress is validated against the
learner's own work, not against how much content they opened.

## What works today

| Area | Status |
| --- | --- |
| Accounts, sessions, roles (student / educator / admin) | Working, scrypt password hashing, httpOnly cookies |
| Onboarding → recommended path | Working, saved to the database |
| Seven published learning paths (24 milestones), plus the adaptive diagnostic, mastery model, daily review and knowledge map | Working, each milestone has theory, guided steps, hands-on task, checks, reflection and hints |
| Classes for educators | Working: create a class, join with a code, assign a path or milestone with a note and due date, see class progress. Learners see their assignments and status. |
| Roadmap, project pages, 7-step lesson flow | Working |
| Validation of learner work | Working: structural checks on the server, JavaScript executed in a sandboxed browser frame |
| Skills with mastery levels 0–5 and spaced review | Working, derived from completed milestones |
| Portfolio, public project page, data export, account deletion | Working |
| Offline: PWA, service worker, IndexedDB downloads/drafts/notes, persistent outbox, idempotent sync, conflict log | Working. Browser flow verified on the production build: download a path, stop the server, open the cached reader, save a note, then sync automatically when the server returns. |
| Low-data mode, text size, high contrast, dyslexia spacing, reduced motion | Working |
| English / Spanish interface and lesson content, separate lesson and tutor language | Working; localized fields checked by automated test |
| AI tutor | Prepared mode verified; live Gemini path implemented but unverified without a key |
| Educator dashboard (progress, gaps, feedback) | Working |
| Account recovery, email verification and guardian consent | Working: single-use reset and verification tokens, optional Resend delivery (without a key the link goes to the server log), age group and guardian consent recorded for children under 13 |
| Backups and data retention | Working: admin API and `npm run backup` / `npm run prune` scripts |
| Admin panel (users, roles, outcomes, content review workflow, circle moderation, opportunity management, Community Impact pilot) | Working, API tested |

## Published paths

Seven paths are published: 24 milestones in total. Only paths with complete stages are
published.

| Path | Milestones | Project |
| --- | --- | --- |
| **Make your money last the month** (`money-basics`) | 2: Know where your money goes; Plan for savings and surprises | My monthly budget |
| **English for work and daily life** (`english-for-work`) | 2: Write a clear short email; Introduce yourself at work | English at work starter pack |
| **Spanish for work and daily life** (`spanish-for-work`) | 2: Greet someone and introduce yourself in Spanish; Ask for help at work in Spanish | Spanish at work starter pack |
| **Mathematics for daily decisions** (`mathematics-daily-decisions`) | 6 across 3 stages: Addition and subtraction; Multiplication and division; Percentages of a total; Ratios and proportion; Algebra basics; Equations and real-world problems | Household budget project |
| **Build a personal expense tracker** (`python-expense-tracker`) | 4: Store one expense; Validate input with functions; Total many expenses by category; Save the data and survive bad input | The expense tracker |
| **Build your first web app** (`web-productivity-app`) | 4: Structure the page with semantic HTML; Lay it out for a small screen; Make it react with JavaScript; Remember tasks after a refresh | The daily focus board |
| **Analyze data and predict a price** (`ai-data-analyzer`) | 4: Describe the data; Clean the data before you trust it; Fit a line to the data; Measure how wrong the model is | The house price predictor |

## Run it

```bash
npm install
cp .env.example .env.local   # optional
npm run dev
```

Open http://127.0.0.1:3000.

Storage is selected when the server starts:

- **Remote PostgreSQL:** set `DATABASE_URL=postgresql://...`. The schema is created on the
  first request and the app no longer needs a local database disk. See
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Local SQLite:** with no `DATABASE_URL`, the database is created at `.data/openlearn.db` on
  the first request.

Demo accounts are seeded only outside production or when `SEED_DEMO_DATA=true`, and are listed
on the sign-in page while enabled:

| Role | Email | Password |
| --- | --- | --- |
| Student | `demo@openlearn.app` | `demo1234` |
| Educator | `educator@openlearn.app` | `educator1234` |
| Admin | `admin@openlearn.app` | `admin1234` |

## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | No | Enables the real AI tutor. Without it the tutor returns prepared hints and says so. |
| `GEMINI_MODEL` | No | Defaults to `gemini-2.5-flash`. |
| `TUTOR_DAILY_LIMIT` | No | Maximum live AI replies per learner in 24 hours. Defaults to 40 (max 200). Prepared replies always stay available. |
| `COMMUNITY_ENABLED` | No | Set to `false` to hide Community Impact and close its learner API. Default is enabled. |
| `DATABASE_URL` | No | PostgreSQL connection string (`postgres://` or `postgresql://`). When set, it overrides `DATABASE_PATH` and uses the remote PostgreSQL driver. |
| `DATABASE_SSL` | No | SSL mode for PostgreSQL: `require`, `no-verify` or `disable`. Uses the driver default when empty. |
| `DATABASE_POOL_MAX` | No | Maximum PostgreSQL pool connections. Defaults to 10. |
| `DATABASE_PATH` | No | SQLite file path when `DATABASE_URL` is not set. Defaults to `.data/openlearn.db`. |
| `SEED_DEMO_DATA` | No | Set `true` to seed the demo student, educator and admin accounts, or `false` to disable them. Defaults to enabled outside production and disabled in production. Never enable demo accounts on a public deployment. |
| `RESEND_API_KEY` | No | Sends verification and password reset emails through Resend. Without it the links are written to the server log and the UI says so. |
| `EMAIL_FROM` | No | Sender for Resend emails. Defaults to `Openlearn <onboarding@resend.dev>`. |
| `RESEND_API_URL` | No | Endpoint for Resend delivery. Defaults to `https://api.resend.com/emails`. The test suite points it to a local mock. |
| `EMAIL_DEV_MODE` | No | Set to `true` only for tests and local setup. Returns verification and reset links in API responses. Never enable in public production. |
| `APP_URL` | No | Public base URL used in email links. Defaults to the request origin. |
| `BACKUP_DIR` | No | Folder for SQLite backups (`npm run backup`). Defaults to `.data/backups`. PostgreSQL uses provider backups or `pg_dump`. |

## Architecture

- **Next.js 16 App Router, React 19, TypeScript, Tailwind v4.** Server Components read the
  database; small client components handle the editor, tutor, offline manager and settings.
- **Storage layer.** `src/lib/db.ts` exposes the async data wrapper and stores; `src/lib/data/`
  holds the drivers (`sqlite.ts` with `node:sqlite`, `postgres.ts` with `pg`) and matching
  schemas. `DATABASE_URL` selects PostgreSQL; otherwise local SQLite is used. All stores await
  the driver, so both engines share the same code path.
- **Content is data.** `src/content/*.ts` holds paths, projects and milestones. Adding a path
  does not touch the UI.
- **Validation never runs learner code on the server.** JavaScript runs in an iframe with
  `sandbox="allow-scripts"` and an opaque origin, with a 4 second watchdog. Python is not
  executed at all: structure is checked and the learner downloads the file to run locally.
  The interface states this.
- **Offline.** `public/sw.js` caches only static assets and explicitly downloaded offline
  pages with their scripts. Personal pages and API responses are never cached by the worker.
  Path payloads, notes, drafts and the outbox live in IndexedDB (`src/lib/offline.ts`). Sync is
  ordered, idempotent (event ids) and uses backoff. The server re-checks completed work; the
  newest edit wins and older edits go to `sync_conflicts` instead of being dropped. Sign-out
  clears local educational data after pending work is sent or explicitly discarded.
- **Security.** Parameterised SQL, scrypt hashes, httpOnly + SameSite cookies, per-IP rate
  limits on auth and per-user limits on the tutor, input length limits, role checks on every
  privileged route, no learner code execution on the server, and a prompt-injection guard in
  the tutor system prompt.

## Limitations (read this)

1. **Content review is a workflow, not a claim.** Lessons exist in English and Spanish and an
   automated test checks localized fields. Editorial status starts as draft. Content is shown
   as approved only after an administrator saves a review with reviewer identity, date and
   notes. No live educator review panel has been completed for a real pilot yet.
2. **Python is not executed.** Only structure is validated. The learner runs the file locally.
3. **Validation is structural.** Checks look for required constructs and, for JavaScript, the
   program's console output. Offline sync re-runs the checks on the server; it never trusts a
   client score or completion flag. A learner can still satisfy a check without understanding;
   the reflection and project rubric are not automatic educator review.
4. **SQLite is single-node; PostgreSQL is supported.** SQLite (default) is fine for a school
   or a pilot. Set `DATABASE_URL` for managed PostgreSQL when deploying or scaling. Rate limits
   are stored in the shared database (`rate_limits` table), so several app instances share them. The app cannot
   run on Cloudflare Workers/Sites as-is: it keeps `node:sqlite` as a local fallback and uses
   Node APIs for password hashing. A Workers deployment needs a different runtime layer.
5. **Email needs a provider key.** Password reset and email verification work end to end, but real delivery needs `RESEND_API_KEY`. Without a key no email leaves the server; the link is written to the server log. `EMAIL_DEV_MODE=true` returns links to the browser and is only for tests and local setup. A guardian email and consent checkbox are recorded for children under 13, but the guardian is not emailed automatically and consent is not independently verified.
6. **Certificates are not accreditation.** Portfolio pages say so.
7. **Live AI is unverified without a key.** Prepared replies are always labelled. The live
   Gemini path has timeout, retry and daily limits, but it was not tested with a real key.
8. **Community Impact is a controlled pilot.** No partner challenges are seeded. Administrators
   can add only challenges with a verified partner. Contributions separate self-reported work,
   platform evidence and recorded partner feedback. There is no open marketplace.
9. **Opportunity records are limited.** Five verified scholarship records exist in code.
   Administrators can add, verify, archive and update records, but unverified or expired
   records are hidden from learners. Other categories stay empty until real records are added.
10. **Offline limits.** Cached offline pages hold one browser profile. Sign-out attempts sync
    first and then clears downloads, notes, drafts and private caches. The production browser
    flow (download, read offline, save a note, sync on reconnect) was verified. A fully
    automated browser test is still not part of `npm test`; `npm test` covers the same journey
    through the API and an accessibility markup scan (document language, one `h1`, skip link,
    image alt text, no empty buttons).
11. **Deployment.** See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for PostgreSQL setup,
    environment variables, migrations, backups and verification. SQLite still needs a Node
    server with a persistent disk; PostgreSQL only needs a Node server. It is not deployed to a
    public URL here.

## Operations

```bash
npm run backup   # SQLite only: writes .data/backups/openlearn-<timestamp>.db (or BACKUP_DIR)
npm run prune    # SQLite only: removes expired sessions/tokens, old conflicts, tutor messages and practice attempts
```

Both scripts refuse to run when `DATABASE_URL` points to PostgreSQL. Use your provider's
backups or `pg_dump` for remote backups. `POST /api/admin/maintenance` with
`{"action":"prune"}` works for both engines; `{"action":"backup"}` is only for SQLite.
Administrators can call `GET /api/admin/maintenance` for counts and, on SQLite, recent backups.
Keep backups outside the project folder in production and schedule them daily. Retention
defaults: auth tokens 30 days after use, sync conflicts 90 days, tutor messages and practice
attempts 180 days.

## Tests and checks

```bash
npx tsc --noEmit
npm run lint
npm run build
npm test
```

`npm run test:e2e` runs the Playwright browser flow (signup, lesson, public portfolio and
offline sync) against a temporary SQLite server; it also needs a successful build and the
Playwright browser.

`npm test` starts a production server on port 3017 with a temporary SQLite database and runs
API tests for origin checks, admin permissions, offline validation and idempotency, prepared
AI modes in Spanish and English, settings, export, content review, moderation, opportunity
management, Community Impact, sign-up/sign-in/sign-out, password recovery, email verification,
guardian consent, classes and assignments, lesson completion rules, portfolio privacy,
accessibility markup, the full learner journey, backups and pruning, and account deletion. It
needs a successful `npm run build` first.

## Test the student journey

1. Sign up, answer onboarding, land on a recommended path.
2. Open the first milestone, read the theory, write code, press **Check my work**.
3. Answer the reflection and press **Unlock next milestone**.
4. Open **Skills** to see the mastery level rise, and **Portfolio** after the last milestone.
5. Open **Offline**, download a path, then stop the server or go offline and open the reader.
6. Sign in as the educator to see progress and gaps; as admin to see impact and roles.

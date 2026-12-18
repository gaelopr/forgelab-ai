# Deployment guide

This project is ready to run against a managed PostgreSQL database, or with its
local SQLite file for development and small single-server setups. Nothing is
published automatically: follow the steps below on your chosen host.

## 1. Data layer and engine selection

The storage layer is in `src/lib/data/`:

- `src/lib/data/sqlite.ts`: local SQLite driver using `node:sqlite`.
- `src/lib/data/postgres.ts`: remote PostgreSQL driver using `pg`.
- `src/lib/data/schema.ts`: equivalent SQL schemas for both engines.
- `src/lib/data/index.ts`: selects the driver at runtime.

Selection rule:

- `DATABASE_URL=postgres://...` or `postgresql://...` uses PostgreSQL.
- With no `DATABASE_URL`, the app uses SQLite at `DATABASE_PATH` (default
  `.data/openlearn.db`).

All stores in `src/lib/db.ts` await the driver, so application code is the same
for both engines. Postgres uses `$1, $2...` placeholders internally; the driver
converts the `?` placeholders used by the stores.

## 2. Create the production database

1. Create a PostgreSQL database with a managed provider (Neon, Supabase,
   Railway, AWS RDS, or similar). Use a dedicated database and user for the app.
2. Copy the connection string. Prefer SSL (`sslmode=require`).
3. The database user needs permission to create tables, indexes and sequences
   (`CREATE TABLE`, `ALTER TABLE`, `CREATE INDEX`, `SELECT/INSERT/UPDATE/DELETE`).
   On first access the app creates the full PostgreSQL schema with
   `CREATE TABLE IF NOT EXISTS` (including all current columns and indexes).
4. If the provider offers a transaction pooler and a direct endpoint, use the
   direct connection for the initial migration, then the pooler for normal
   traffic if you prefer. Both work with `pg`; the pool size is controlled by
   `DATABASE_POOL_MAX`.
5. Keep the connection string out of Git and out of build logs.

There is no separate migration command. The first request that touches the
database runs the schema migration automatically.

## 3. Environment variables

Set these on the hosting provider (never commit real values):

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes for remote DB | PostgreSQL connection string (`postgres://` or `postgresql://`). Takes priority over `DATABASE_PATH`. |
| `DATABASE_SSL` | No | `require`, `no-verify`, `disable`, or empty for the `pg` default. Use `require` (or `no-verify` only if the provider requires it) in production. |
| `DATABASE_POOL_MAX` | No | Maximum connections in the PostgreSQL pool. Default `10`. Keep it below the provider limit, especially on serverless hosts. |
| `DATABASE_PATH` | No | SQLite file path when `DATABASE_URL` is empty. Default `.data/openlearn.db`. Not used with PostgreSQL. |
| `APP_URL` | Recommended | Public base URL used in verification and password-reset links, e.g. `https://your-domain.example`. Defaults to the request origin. |
| `RESEND_API_KEY` | No | Enables real delivery of verification and password-reset emails through Resend. Without it links are written to the server log. |
| `EMAIL_FROM` | No | Sender for Resend emails. Defaults to `Openlearn <onboarding@resend.dev>`. |
| `RESEND_API_URL` | No | Endpoint for Resend email delivery. Defaults to `https://api.resend.com/emails`. Used by the mock test; keep the default in production. |
| `EMAIL_DEV_MODE` | No | Set `true` only for tests and local setup: returns verification/reset links in API responses. Never enable in production. |
| `SEED_DEMO_DATA` | No | Seeds the demo student, educator and admin accounts when there are no users yet. Default is enabled outside production and disabled in production. Do not enable on a public deployment. |
| `GEMINI_API_KEY` | No | Enables live AI tutor replies. Without it the tutor returns prepared hints and says so. |
| `GEMINI_MODEL` | No | Gemini model name. Default `gemini-2.5-flash`. |
| `TUTOR_DAILY_LIMIT` | No | Maximum live AI replies per learner in 24 hours. Default `40`, maximum `200`. |
| `COMMUNITY_ENABLED` | No | Set `false` to hide Community Impact and close its learner API. Enabled by default. |
| `BACKUP_DIR` | No | Folder for local SQLite backups. Default `.data/backups`. Not used with PostgreSQL. |

Runtime requirement: Node.js 24 LTS (Node.js 22.5+ is the minimum because of
`node:sqlite`). A PostgreSQL deployment does not need a persistent local disk.

## 4. Build and start

```bash
npm ci
npm run build
npm start
```

Set `PORT` if the host requires a specific port (default `3000`). The app needs
a long-running Node.js server (Next.js `next start`); it is not configured for
static export or Cloudflare Workers.

### First production administrator

With `SEED_DEMO_DATA` disabled in production, the demo accounts are not created
and the sign-in page hides the demo credentials. Create the first administrator
manually:

1. Sign up normally in the app with the account that will be administrator.
2. Run the promotion script on the server with the same database variables as
the app (`DATABASE_URL` for PostgreSQL, or `DATABASE_PATH` for SQLite):

```bash
npm run promote-admin -- you@example.com
```

The script uses the app's data layer, so it works with both SQLite and
PostgreSQL. It prints a message when the account does not exist, is already an
admin, or was promoted.

3. Sign out and sign in again to get an admin session.

Set `APP_URL` and the email variables before inviting real users; otherwise
verification emails cannot be delivered until `RESEND_API_KEY` is configured.

## 5. Backups and retention with PostgreSQL

Local file backups are SQLite-only:

- `npm run backup` and `POST /api/admin/maintenance` with `{"action":"backup"}`
  refuse to run when `DATABASE_URL` is PostgreSQL.
- `npm run prune` also refuses to run against PostgreSQL.
- `GET /api/admin/maintenance` returns `remote: true` and an empty backup list
  on PostgreSQL.

For PostgreSQL use the provider's automated backups / point-in-time recovery, or:

```bash
pg_dump --format=custom --no-owner "$DATABASE_URL" > openlearn-$(date +%F).dump
# Restore into an empty database:
pg_restore --no-owner --dbname "$DATABASE_URL" openlearn-YYYY-MM-DD.dump
```

Retention cleanup works on both engines through an authenticated admin request:

```http
POST /api/admin/maintenance
Content-Type: application/json

{"action":"prune"}
```

Retention defaults: expired sessions, auth tokens 30 days after use, sync
conflicts 90 days, tutor messages and practice attempts 180 days. Schedule this
call (or the equivalent `DELETE` statements in `runRetention`) according to your
policy.

## 6. Health, errors and scaling

- `GET /api/health` is a public probe for the hosting platform. It checks the
database with `SELECT 1` and returns `200` with `{"status":"ok","database":"postgresql"|"sqlite"}` or `503` when the database is unreachable. It returns no personal data.
- Server errors are logged by `src/instrumentation.ts` as one JSON line on stderr with the message, short stack, path, method and route. Cookies and authorization headers are not logged. The hosting provider's log viewer or log collector can read these lines.
- Email failures are logged as `[email:failed]` with the Resend status. A production server without `RESEND_API_KEY` logs `[email:not-configured]` and does not deliver mail.
- Rate limits for sign-in, password reset, circles, reviews, drafts, submissions and the tutor are stored in the `rate_limits` table of the shared database (SQLite or PostgreSQL). All app instances see the same counters, so horizontal scaling works without an extra service. Expired windows are removed by the retention prune.
- The public link/IP keys use the first value of `X-Forwarded-For`. Make sure the host or reverse proxy overwrites this header from the real client address.

## 7. Deployment checks

Before publishing, run locally or in CI:

```bash
npx tsc --noEmit
npm run lint
npm run build
npm test
npm run test:e2e
```

`npm test` uses a temporary SQLite database and sets `SEED_DEMO_DATA=true`.
It also starts a local mock Resend server and checks that signup and password reset emails contain working verification and reset links. To run the same API tests against PostgreSQL, set `TEST_DATABASE_URL` (and
`TEST_DATABASE_SSL=disable` for a local server):

```bash
TEST_DATABASE_URL="postgres://user:pass@host:5432/openlearn_test" npm test
```

Use an empty test database. The remote run expects file backups to be refused
and checks the remote maintenance response instead.

`npm run test:e2e` runs the Playwright browser flow (signup, lesson, public
portfolio and offline sync) against a temporary SQLite server.

`.github/workflows/ci.yml` runs typecheck, lint, build, SQLite API tests,
browser tests, PostgreSQL API tests, and a `pg_dump`/`pg_restore` check against
a temporary PostgreSQL 16 service on every push and pull request. The restore
check compares the user count in the original and restored databases.

To validate the PostgreSQL path with a real managed provider before publishing,
run the production server with `DATABASE_URL` pointing to a staging database,
then smoke test: signup, login, onboarding, opening a lesson, completing it,
public portfolio, admin maintenance counts, and one restart to confirm data
persists. Also restore one provider backup into an empty database and check that
an account created before the backup can still sign in.

## 8. Before going public (checklist)

- [ ] `DATABASE_URL` points to the production PostgreSQL database with SSL.
- [ ] `APP_URL` is the real HTTPS URL.
- [ ] `EMAIL_DEV_MODE` is unset or `false`; `RESEND_API_KEY` and `EMAIL_FROM` are set if real email is needed. Send one password-reset email to a real inbox and open the link.
- [ ] `SEED_DEMO_DATA` is unset or `false`; demo accounts do not exist; first admin promoted with `npm run promote-admin`.
- [ ] Automated PostgreSQL backups are enabled in the provider and a restore was tested.
- [ ] Retention prune is scheduled.
- [ ] HTTPS is terminated by the host/proxy (session cookies use `Secure` in production).
- [ ] Rate limits use the shared database table; the host or proxy overwrites `X-Forwarded-For` with the real client IP.
- [ ] `GET /api/admin/maintenance` reports `remote: true` and expected table counts.
- [ ] `GET /api/health` returns `200` with `status: "ok"` and the correct database.
- [ ] The host health check points to `/api/health`, and logs show JSON `request_error` lines on failures.
- [ ] If the live AI tutor is part of the launch, set `GEMINI_API_KEY` and send one real tutor question to confirm a live reply; otherwise keep it unset and only prepared replies are shown.

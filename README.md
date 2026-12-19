# Strativu Community

The website of Strativu Community, an Azerbaijan-based community of students, developers, cybersecurity specialists, product builders, founders and mentors, run by Strativu, an AI-native venture studio.

V1 turns visitors into registered members (a row in the `members` table is the official definition of a member) and shows the community's value, audiences and events.

|                   |                                                                                   |
| ----------------- | --------------------------------------------------------------------------------- |
| `apps/web`        | Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + next-intl (`/az`, `/en`) |
| `apps/api`        | NestJS 12 + Prisma 7 + SQLite (default) or PostgreSQL, chosen in `.env`           |
| `packages/shared` | zod schemas and TypeScript types shared by both apps                              |

## Requirements

- Node.js **26 LTS** (see `.nvmrc`)
- pnpm **12** (`npm install -g pnpm@12`; Node 26 no longer bundles corepack)
- Docker with Compose, only if you use PostgreSQL (SQLite needs nothing extra)

## Local setup

```bash
# 1. Install dependencies
pnpm install

# 2. Environment files: created automatically by `pnpm install` from the .env.example
#    files if missing. Same thing manually (-n never overwrites):
cp -n .env.example .env
cp -n apps/api/.env.example apps/api/.env
cp -n apps/web/.env.example apps/web/.env.local

# 3. Create/migrate the database (SQLite file at apps/api/prisma/dev.db by default)
pnpm db:migrate

# 4. Run web (http://localhost:3000) and api (http://localhost:4000) together
pnpm dev
```

Then open:

- Site: http://localhost:3000 (redirects to `/az`)
- API health: http://localhost:4000/api/v1/health
- API docs (Swagger): http://localhost:4000/api/docs

## Database: SQLite or PostgreSQL

The database is chosen in `apps/api/.env`:

```bash
# SQLite (default): a single file, no Docker
DATABASE_PROVIDER=sqlite
DATABASE_URL=file:./prisma/dev.db          # relative to apps/api

# PostgreSQL
DATABASE_PROVIDER=postgresql
DATABASE_URL=postgresql://strativu:strativu@localhost:5434/strativu_community?schema=public
```

To switch to PostgreSQL: edit those two lines, run `pnpm db:up` (starts the Docker container on port 5434), then `pnpm db:migrate`. To switch back, restore the SQLite lines and run `pnpm db:migrate`. Data is not copied between the two.

How it works: Prisma can't read the provider from an env variable inside a schema, so there is one schema per provider (`apps/api/prisma/sqlite/` and `apps/api/prisma/postgresql/`, each with its own migrations). `prisma.config.ts` picks the folder from `DATABASE_PROVIDER`, and the API picks the matching driver adapter at runtime. The models must stay identical in both files (a unit test enforces it), so **a model change means editing both schemas and running `pnpm db:migrate` once per provider**.

## Commands

| Command                                    | What it does                                                                           |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `pnpm dev`                                 | Builds `packages/shared`, then runs web and api in watch mode                          |
| `pnpm build`                               | Production build of everything (shared first)                                          |
| `pnpm lint`                                | ESLint in every package                                                                |
| `pnpm typecheck`                           | `tsc --noEmit` in every package                                                        |
| `pnpm test`                                | Unit tests (shared schemas, members/auth services, CSV, schema parity)                 |
| `pnpm test:e2e`                            | API e2e tests (sign up, login, profile, admin, CSRF, rate limits) on the configured DB |
| `pnpm format`                              | Prettier on the whole repo                                                             |
| `pnpm db:up` / `pnpm db:down`              | Start / stop the dev PostgreSQL container (only needed for PostgreSQL)                 |
| `pnpm db:migrate`                          | `prisma migrate dev` for the configured provider; also regenerates the client          |
| `pnpm db:studio`                           | Prisma Studio to browse the data                                                       |
| `pnpm --filter @strativu/web brand:assets` | Regenerate logo lockup, favicon and OG image from `public/brand/strativu-logo.jpg`     |

If you change `packages/shared` while `pnpm dev` is running, rebuild it with `pnpm --filter @strativu/shared build` (or run `pnpm --filter @strativu/shared dev` in another terminal).

## Accounts and roles

- **Sign up** (`/signup`) creates the member record and the login in one step. `/join` redirects there (UTM tags are kept).
- **Log in** at `/login`. Sessions are server-side: the browser holds an `httpOnly`, `SameSite=Lax` cookie with a random token, and the database stores only its SHA-256 hash. Passwords are hashed with argon2id.
- **Profile** (`/profile`): edit name, background, interests and contact language; change password (logs out other devices); delete the account; log out.
- **Admin panel** (`/admin`): member stats, search and filter, CSV export, member detail with journey stage and role, delete.

**Make yourself an admin:** put your email in `ADMIN_EMAILS` in `apps/api/.env` (comma-separated), restart the API, then sign up or log in with that email. From then on you can promote others in the admin panel. There must always be at least one admin.

Not built yet: password reset by email and email verification (no email sending exists yet). The login page tells people to write to contact@strativu.com instead.

## API

All routes are under `/api/v1`. Errors always use the shared `ApiErrorResponse` shape (`error.code` is stable and machine-readable). Full, interactive docs: `/api/docs`.

| Method                     | Path                        | Access | Notes                                                                                   |
| -------------------------- | --------------------------- | ------ | --------------------------------------------------------------------------------------- |
| `GET`                      | `/health`                   | public | Database connectivity (503 if down)                                                     |
| `POST`                     | `/auth/signup`              | public | Creates member + session. `409 MEMBER_EMAIL_EXISTS`. Strict rate limit                  |
| `POST`                     | `/auth/login`               | public | `401 INVALID_CREDENTIALS` (same error for unknown email). Strict rate limit             |
| `POST`                     | `/auth/logout`              | public | Revokes the current session                                                             |
| `GET`                      | `/auth/me`                  | member | The signed-in member (`401 UNAUTHENTICATED` otherwise)                                  |
| `PATCH`                    | `/account`                  | member | Update own profile                                                                      |
| `POST`                     | `/account/password`         | member | Change password; revokes other sessions                                                 |
| `DELETE`                   | `/account`                  | member | Delete own account (password required)                                                  |
| `GET`                      | `/admin/stats`              | admin  | Counts for the dashboard                                                                |
| `GET`                      | `/admin/members`            | admin  | `?q=&segment=&page=`                                                                    |
| `GET`                      | `/admin/members/export.csv` | admin  | Same filters; UTF-8 CSV with formula-injection protection                               |
| `GET` / `PATCH` / `DELETE` | `/admin/members/:id`        | admin  | Detail, change `journeyStage`/`role`, delete (`409 LAST_ADMIN` protects the last admin) |

State-changing requests from a foreign `Origin` are rejected (`403 FORBIDDEN`) on top of the `SameSite=Lax` cookie.

## Deployment notes

- Browsers never call the API directly: the web app proxies `/api/v1/*` to `API_INTERNAL_URL` (`apps/web/next.config.ts`), so cookies are first-party and no CORS is needed.
- **The API must not be reachable from the internet directly.** It trusts one proxy hop (`TRUST_PROXY=true`) to read client IPs for rate limiting, and the public reverse proxy in front of the web app (e.g. nginx) must set `X-Forwarded-For`.
- Set `NODE_ENV=production` so the session cookie is `Secure` (or set `COOKIE_SECURE=true`), and serve the site over HTTPS.

## Containers

Only PostgreSQL runs in Docker for now (and only when selected). With SQLite, mount a volume for the database file and point `DATABASE_URL` at it with an absolute path (e.g. `file:/data/strativu.db`). The apps are container-ready: Next.js builds with `output: 'standalone'`, both apps read all configuration from environment variables, and the API validates its environment at boot and exits if anything is missing. Production Dockerfiles are not written yet.

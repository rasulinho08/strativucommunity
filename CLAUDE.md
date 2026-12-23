# CLAUDE.md

## Project

Strativu Community website: the home base of an Azerbaijan-based tech community (students, developers, cybersecurity people, product builders, founders, mentors) run by Strativu, an AI-native venture studio.

V1 goal: turn visitors into registered members. **A row in the `members` table is the official definition of a member.** The site also presents the value path (Knowledge → Connection → Trust → Ecosystem), audiences, and (later) events and a content hub.

Public languages: Azerbaijani (`az`, default) and English (`en`). Self-hosted later on our own server. Only local development exists today, but keep everything container-friendly (env-driven config, no host assumptions).

## Layout

```
apps/web         Next.js 16 App Router, Tailwind v4, next-intl. src/app/[locale]/...
apps/api         NestJS 12 (ESM), Prisma 7, SQLite (default) or PostgreSQL. src/<feature>/ modules
packages/shared  zod schemas + types (dual ESM/CJS via tsup). Single source of truth for validation
docker-compose.yml  dev PostgreSQL only (host port 5434), needed only when DATABASE_PROVIDER=postgresql
```

## Commands

```bash
pnpm install
pnpm db:migrate                 # migrations for the configured provider (SQLite by default)
pnpm db:up                      # only when using PostgreSQL
pnpm dev                        # web :3000 + api :4000 (shared is built first)
pnpm lint | pnpm typecheck | pnpm test | pnpm test:e2e | pnpm build | pnpm format
pnpm db:studio
```

Toolchain: Node 26 LTS, pnpm 12. Dependency build scripts must be allowed explicitly in `pnpm-workspace.yaml` (`allowBuilds`).

## Conventions

- **API feature modules.** Each feature lives in `apps/api/src/<feature>/` with its own module, controller, service and DTO, and is imported in `app.module.ts`. Add events/posts/mentors the same way.
- **Shared schemas are the single source of truth for validation.** Define request schemas in `packages/shared`. In the API, wrap them with `createZodDto(schema)`; the global `ZodValidationPipe` validates any parameter typed with such a class. The web form uses the same schema via `zodResolver`. Never duplicate validation rules.
- **Database provider comes from `.env`.** `DATABASE_PROVIDER=sqlite|postgresql` (in `apps/api/.env`) selects `prisma/<provider>/schema.prisma` and its migrations (`prisma.config.ts`) and the driver adapter (`src/prisma/prisma.service.ts`: libSQL or pg). The two schemas must define identical models; only the datasource and `@db.*` native types may differ (`schema-parity.spec.ts` enforces it). For a model change: edit both schemas, then run `pnpm db:migrate` once per provider so each gets its own migration. Avoid provider-specific features (scalar lists, raw SQL); e.g. `interests` is a `Json` array, not `String[]`.
- **Auth.** Session cookie (`strativu_session`, httpOnly, SameSite=Lax) holding a random token; the DB stores its SHA-256 hash (`sessions` table). Passwords: argon2id via `PasswordService`. Protect routes with `@Authenticated()` or `@AdminOnly()` and read the user with `@CurrentMember()`. Never return `passwordHash`: map rows through `toSessionUser` / `toAdminMember`. `ADMIN_EMAILS` only ever promotes; demotion happens in the admin panel, and the last admin can't be removed.
- **Same-origin API.** The browser calls `/api/v1/...` on the web app; the route handler `app/api/v1/[...path]/route.ts` forwards it to the API with the visitor's IP/country and the `PROXY_SECRET` header (the API refuses requests without it when it is set; `common/client-context.ts`). Read the caller with `@Client()`. Browser code uses `@/lib/api`; Server Components use `serverApi()` from `@/lib/api/server` (forwards the session cookie). Member-only pages call `requireUser()`, admin pages `requireAdmin()` (404 for non-admins) from `@/lib/auth/session`. The header learns the session client-side via `AuthProvider`/`useAuth()` so public pages stay static.
- **Activity and audit.** Account events go through `ActivityService.recordAuth`, admin changes through `ActivityService.audit` (add new actions to `AUDIT_ACTIONS` in shared and to `admin.audit.actions` messages).
- **Analytics** are first-party and cookie-free (`analytics/`): daily-rotating visitor hash, no IP stored. Never add third-party trackers.
- **Site settings and event types.** Admin-editable values live in `site_settings` (one JSON per key, schemas in `packages/shared/src/program.ts`, read with `SettingsService` in the API and `getSettings()` in the web). Event types are rows in `event_categories`; `Event.type` holds the slug.
- **3D home page.** `components/scene/mark-scene.ts` (three.js, loaded after hydration by `SceneStage`) draws the community mark as one solid object. It drops into a section once and then stays still; the owner rejected spinning, constant motion and splitting it apart. Only sections with `data-scene="hero|programs|cta"` and one child `data-scene-anchor` show it; leave it out of the others. Links with `data-scene-lit` make it glow. Without WebGL or with reduced motion the flat logo (`.scene-still`) shows. Literal colours are allowed only in that scene file.
- **Home motion.** Everything moves once and settles: headings use `SharpTitle`, blog cards `BlogDrop`, the Socials band opens and closes with `StripeWipe`, the footer name is `StringWordmark` (moves only when touched). No loops or scroll-driven rotation.
- **Mentorship applications.** Google Form responses are imported in Admin → Mentorship (CSV or paste). `parseApplications` in `packages/shared` reads the sheet by its headings; rows are unique by email + time, so repeating an import is safe. They are personal data: never log or commit them.
- **Team page.** `/team` reads its people from the `team` site setting (Admin → Site → Komanda səhifəsi).
- **Header.** Three links: Events, Blog, Team. Mentorship is one programme, not a header section: link it from /events, the home "programs" section and the footer.
- **Mentors added by admins.** Admin → Mentors → "Mentor əlavə edin" (`POST /admin/mentors`) creates a member row without a password (or attaches to an existing email) plus an approved mentor profile; the admin must confirm the mentor's consent. `PUT /admin/mentors/:memberId` edits it.
- **Home campaign screen.** While spotlight posters with an image are live (Admin → Spotlight), `getShowcase()` (`components/home/Showcase.tsx`) returns a campaign first screen that replaces the hero's top block (the command palette stays): a 3D poster coverflow with pointer tilt, a countdown to the earliest `endsAt`, and the lead poster's link as the apply button. With no live poster it returns null and the normal hero shows, so a campaign ends on its own. The New Year look only shows when an admin turns the seasonal theme on.
- **Mentorship program.** `/mentorship` and `/mentorship/[handle]` embed the mentor's Calendly; the page records bookings when Calendly posts `calendly.event_scheduled`, and `/mentorship/[handle]/feedback` collects session feedback. Share images come from `opengraph-image.tsx` files via `src/lib/og.tsx`.
- **CSRF.** `OriginGuard` rejects state-changing requests from origins not in `CORS_ORIGINS`.
- **Errors use the shared `ApiErrorResponse` shape** with an `ApiErrorCode`. Throw `ApiException(status, code, message)`; the global filter formats everything else.
- **Rate limits.** The global `default` throttler applies everywhere. Public write endpoints also get `@StrictThrottle()`.
- **Imports in the API** use the `#/…` alias (package.json `imports`, resolves to `src` in types/tests and `dist` at runtime) with `.js` extensions (NodeNext ESM). The web app uses `@/…`.
- **i18n keys for all user-facing text.** Every string the user sees comes from `apps/web/messages/{az,en}.json` (typed via `src/i18n/global.d.ts`). Azerbaijani copy is written natively (respectful "siz" form, "icma" for community) and is reviewed by a native speaker, so keep copy in message files only.
- **No hardcoded channel links.** Official channels and the contact email live in `apps/web/src/config/channels.ts`.
- **Logo only through `Logo`** (`apps/web/src/components/brand/Logo.tsx`): the Strativu Community mark (a PNG made transparent from `public/brand/community-logo.jpg` by `brand:assets`, which also writes the favicon and OG image) plus a live-text wordmark; `variant="strativu"` is the parent Strativu tent for the "by Strativu" links (URL in `config/channels.ts`). When a transparent SVG arrives, change only that file.
- **Design tokens** are in `apps/web/src/app/globals.css` (`@theme`). Rules (contrast, gradient usage, components) are in `apps/web/DESIGN_SYSTEM.md`. No raw hex in components.
- **Use locale-aware navigation** (`@/i18n/navigation` `Link`/`useRouter`), not `next/link`.
- **Accessibility baseline:** visible focus (global), labelled controls, errors linked via `aria-describedby`, ≥ 24px targets (44px for primary controls), reflow at 320px, `prefers-reduced-motion` respected.

## Skills to use

When the following skills are available, use them. If any is not installed, tell the user instead of skipping it silently.

- `frontend-design:frontend-design`: when building pages and components (distinctive, intentional look, not templated defaults)
- `design:design-system`: for the Tailwind theme tokens and component conventions
- `design:ux-copy`: for all az/en microcopy, errors, empty states and CTAs
- `design:accessibility-review`: on the `/signup` and `/login` forms and every new page before finishing
- `design:design-critique`: after each major page, before moving on

## Not yet built

- Password reset and email verification (SMTP exists now, via `MailService`)
- Changing your own email address (members are told to write to contact@strativu.com)
- Events (the home page shows an empty-state placeholder), mentors
- Welcome email after signing up
- Turnstile/captcha on the join form
- Transparent SVG of the community mark; currently derived from a JPEG
- CI/CD (production Dockerfiles and `docker-compose.prod.yml` exist; see `DEPLOY.md`)

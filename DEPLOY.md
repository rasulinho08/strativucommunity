# Deploying Strativu Community (Docker)

Stack: PostgreSQL → one-off `migrate` job → API (NestJS) → web (Next.js). Only the web container publishes a port; the API and database are reachable only inside the compose network.

## First launch

On the server (Docker + Compose installed, outbound internet for the build):

```bash
git clone git@github.com:Strativuco/Strativu_Community.git && cd Strativu_Community
cp .env.prod.example .env.prod      # fill SITE_URL, POSTGRES_PASSWORD, ADMIN_EMAILS
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
curl -s http://127.0.0.1:3000/az -o /dev/null -w '%{http_code}\n'   # expect 200
```

Point the reverse proxy (Nginx Proxy Manager / Cloudflare) at `127.0.0.1:3000` (or at the `web` container when the proxy shares a Docker network) and serve the site over HTTPS on the same host that `SITE_URL` names. Sign up with an email listed in `ADMIN_EMAILS` to get `/admin`.

## Update

```bash
git pull
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

Migrations run automatically (`migrate` service) before the new API starts. Changing `SITE_URL` needs a rebuild of the web image (it is baked into the bundle).

## Backup and restore (PostgreSQL)

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U strativu strativu_community | gzip > backup-$(date +%F).sql.gz
```

## Website on Vercel, API on Render

`render.yaml` is a Render Blueprint: a Docker web service for the API (`apps/api/Dockerfile`,
migrations run on start with `RUN_MIGRATIONS=true`) and a PostgreSQL database.

- Render's free plan blocks SMTP ports 465/587, so use `MAIL_PROVIDER=resend` (or `brevo`) with
  `MAIL_API_KEY`, and verify strativu.com in that provider (DNS records in Cloudflare).
- Free web services sleep after inactivity; the first request then takes up to ~1 minute (the
  web proxy waits up to 58 s). Free Render PostgreSQL databases expire after a limited time:
  move to a paid instance before relying on it.
- In Vercel set `API_INTERNAL_URL=https://<service>.onrender.com` and the same `PROXY_SECRET`.

## Website on Vercel, API on our server

This is the current setup: community.strativu.com is served by Vercel, the API and PostgreSQL run
on the Strativu server with this compose file.

1. On the server, fill `.env.prod` (`SITE_URL=https://community.strativu.com`, `PROXY_SECRET`,
   `APP_SECRET`, SMTP) and start the stack. The `web` container may run too; it is not used by
   Vercel.
2. In Nginx Proxy Manager add a proxy host **api.strativu.com** → `http://<host>:4000` (the
   API is published on `API_BIND:API_PORT`, localhost by default; if NPM runs in Docker, set
   `API_BIND` to the Docker bridge address or put NPM on the same network) with a Let's Encrypt
   certificate. In Cloudflare add the `api` A record to the server.
3. In Vercel (project `strativu-community`) set, for Production:
   - `API_INTERNAL_URL=https://api.strativu.com`
   - `PROXY_SECRET=<same value as on the server>`
     then redeploy.
4. Check: `https://api.strativu.com/api/v1/health` answers 200, any other API URL opened
   directly answers 403, and signing up on community.strativu.com works.

How it fits together: the browser only talks to `community.strativu.com`. `/api/v1/*` there is a
Next.js route (`apps/web/src/app/api/v1/[...path]/route.ts`) that forwards the request to the API
with the visitor's IP and country and the `X-Strativu-Proxy` secret. The API refuses requests
without the secret (except `/health`), so its IP-based rate limits and logs can't be faked.

## Email (newsletter)

Sending uses SMTP, by default the Zoho mailbox **community@strativu.com**:

- Create an app-specific password in Zoho for that mailbox and put it in `SMTP_PASSWORD`
  (`SMTP_HOST=smtp.zoho.com`, or `smtp.zoho.eu` for an EU account; port 465, `SMTP_SECURE=true`).
- In Cloudflare DNS make sure strativu.com has Zoho's SPF (`include:zoho.com`), DKIM and a DMARC
  record, otherwise newsletters land in spam.
- Admin → Newsletter shows whether sending is configured. Without SMTP, sign-ups are kept as
  "awaiting confirmation" and campaigns can't be sent.
- `MAIL_SEND_DELAY_MS` (default 1500) spaces out campaign emails to stay under Zoho's limits.

## Data and retention

Page views (cookie-free, no IP stored), account events (masked IP), the admin audit log, expired
sessions and unconfirmed newsletter sign-ups are deleted automatically every 6 hours after
`PAGE_VIEW_RETENTION_DAYS` (400), `AUTH_EVENT_RETENTION_DAYS` (365), `AUDIT_LOG_RETENTION_DAYS`
(730) and 30 days respectively. Keep these in line with the privacy policy
(`apps/web/messages/*.json` → `legal.privacy`).

## Production checklist

Required before a public launch:

- [ ] `SITE_URL` is the real HTTPS URL; `COOKIE_SECURE=true`; the proxy sets `X-Forwarded-For` and `X-Forwarded-Proto`.
- [ ] Strong `POSTGRES_PASSWORD`; `.env.prod` is not in git; the database port is not published.
- [ ] `ADMIN_EMAILS` set to the founders' emails.
- [ ] Daily database backup (cron + the command above, copied off the server) and one tested restore.
- [ ] `PROXY_SECRET` (same on server and Vercel) and `APP_SECRET` set; direct API calls answer 403.
- [ ] SMTP configured and SPF/DKIM/DMARC in place; a test campaign arrives in the inbox, not spam.
- [ ] Privacy policy, terms and cookie policy (`/privacy`, `/terms`, `/cookies`) reviewed by a lawyer:
      company name, address and the list of processors (Vercel, Contabo, Cloudflare, Zoho).

Soon after launch (see CLAUDE.md "Not yet built"):

- [ ] Password reset and email verification (SMTP is now in place for the newsletter).
- [ ] Captcha (Turnstile) on signup/join, uptime monitoring on `/api/v1/health` through the site.
- [ ] CI (lint, typecheck, test, image build) and a transparent SVG logo.
- [ ] Slimmer API image (`pnpm deploy --prod` plus a separate migrate image).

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

## Production checklist

Required before a public launch:

- [ ] `SITE_URL` is the real HTTPS URL; `COOKIE_SECURE=true`; the proxy sets `X-Forwarded-For` and `X-Forwarded-Proto`.
- [ ] Strong `POSTGRES_PASSWORD`; `.env.prod` is not in git; the database port is not published.
- [ ] `ADMIN_EMAILS` set to the founders' emails.
- [ ] Daily database backup (cron + the command above, copied off the server) and one tested restore.
- [ ] Privacy policy page (the site collects personal data) and a link to it from the signup form.

Soon after launch (see CLAUDE.md "Not yet built"):

- [ ] Email sending (SMTP, e.g. the existing Zoho mailbox): confirmation email, password reset, email verification.
- [ ] Captcha (Turnstile) on signup/join, analytics, uptime monitoring on `/api/v1/health` through the site.
- [ ] CI (lint, typecheck, test, image build) and a transparent SVG logo.
- [ ] Slimmer API image (`pnpm deploy --prod` plus a separate migrate image).

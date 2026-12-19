# syntax=docker/dockerfile:1
# Build context: the repository root (see docker-compose.prod.yml).
#   docker build -f apps/api/Dockerfile -t strativu-community-api .
#
# Production uses PostgreSQL, so the Prisma client is generated from the postgresql schema.
# The same image runs the API and the one-off `prisma migrate deploy` job.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-bookworm-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN npm install -g pnpm@12.23.0
WORKDIR /app

# ── build ───────────────────────────────────────────────────────────────────
FROM base AS build
# CI=true makes the repo's postinstall hook skip creating local .env files.
ENV CI=true

# Manifests first so the dependency layer is cached until a lockfile or package.json changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY scripts ./scripts
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter @strativu/api...

COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/api apps/api

# Build-time only: `prisma generate` needs a provider and a syntactically valid URL, never connects.
ENV DATABASE_PROVIDER=postgresql
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN pnpm --filter @strativu/shared build && pnpm --filter @strativu/api build

# ── runtime ─────────────────────────────────────────────────────────────────
# Keeps the workspace node_modules (including the Prisma CLI and its engines) so the same image
# can run `prisma migrate deploy`. Slimming it down with `pnpm deploy` is a later optimisation.
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app /app
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# RUN_MIGRATIONS=true applies pending migrations before starting (for hosts without a separate
# release step, e.g. Render's free plan). docker-compose.prod.yml runs them in its own service.
CMD ["sh", "-c", "if [ \"$RUN_MIGRATIONS\" = \"true\" ]; then pnpm db:deploy; fi && exec node dist/main.js"]

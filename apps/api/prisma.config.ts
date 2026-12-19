import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

/**
 * DATABASE_PROVIDER (in .env) selects the schema and migration history:
 *   sqlite     → prisma/sqlite/      (default; DATABASE_URL="file:./prisma/dev.db")
 *   postgresql → prisma/postgresql/  (DATABASE_URL="postgresql://...", see docker-compose.yml)
 */
const provider = process.env.DATABASE_PROVIDER ?? 'sqlite';
if (provider !== 'sqlite' && provider !== 'postgresql') {
  throw new Error(`DATABASE_PROVIDER must be "sqlite" or "postgresql" (got "${provider}").`);
}

export default defineConfig({
  schema: `prisma/${provider}/schema.prisma`,
  migrations: {
    path: `prisma/${provider}/migrations`,
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});

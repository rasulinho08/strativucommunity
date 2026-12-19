import { z } from 'zod';

const booleanString = z.enum(['true', 'false']).transform((value) => value === 'true');

export const DATABASE_PROVIDERS = ['sqlite', 'postgresql'] as const;
export type DatabaseProvider = (typeof DATABASE_PROVIDERS)[number];

/** Every environment variable the API reads. Validated once at boot; the app fails fast on errors. */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    /** Must match the Prisma schema the client was generated from (see prisma.config.ts). */
    DATABASE_PROVIDER: z.enum(DATABASE_PROVIDERS).default('sqlite'),
    DATABASE_URL: z.string().min(1),
    CORS_ORIGINS: z
      .string()
      .min(1)
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.url()).min(1)),
    THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
    /** General per-IP limit. One page view can make 3–4 API calls (browser + server side). */
    THROTTLE_LIMIT: z.coerce.number().int().positive().default(300),
    /** Per-IP limit for sensitive public writes (sign up, log in, password changes). */
    MEMBERS_CREATE_LIMIT: z.coerce.number().int().positive().default(5),
    SWAGGER_ENABLED: booleanString.default(true),
    TRUST_PROXY: booleanString.default(false),
    /** How long a login lasts. */
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    /** Send the session cookie only over HTTPS. Defaults to true in production. */
    COOKIE_SECURE: booleanString.optional(),
    /**
     * Comma-separated emails that are made admins when they sign up or log in.
     * Use it to create the first admin; more admins can be promoted from the admin panel.
     */
    ADMIN_EMAILS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((email) => email.trim().toLowerCase())
          .filter(Boolean),
      ),
  })
  .superRefine((env, ctx) => {
    const ok =
      env.DATABASE_PROVIDER === 'sqlite'
        ? env.DATABASE_URL.startsWith('file:')
        : /^postgres(ql)?:\/\//.test(env.DATABASE_URL);
    if (!ok) {
      ctx.addIssue({
        code: 'custom',
        path: ['DATABASE_URL'],
        message:
          env.DATABASE_PROVIDER === 'sqlite'
            ? 'With DATABASE_PROVIDER=sqlite, DATABASE_URL must start with "file:" (e.g. file:./prisma/dev.db).'
            : 'With DATABASE_PROVIDER=postgresql, DATABASE_URL must start with "postgresql://".',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return result.data;
}

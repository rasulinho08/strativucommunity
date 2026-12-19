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
    /**
     * How many reverse proxies sit in front of the API ("true" = 1). Behind Vercel → Nginx Proxy
     * Manager it is 2. Ignored for requests that carry a valid PROXY_SECRET (see below).
     */
    TRUST_PROXY: z
      .string()
      .default('false')
      .transform((value) => (value === 'true' ? 1 : value === 'false' ? 0 : Number(value)))
      .pipe(z.number().int().min(0).max(5)),
    /**
     * Shared secret between the web app's /api/v1 proxy and the API. When set, the web app sends
     * the visitor's real IP and country in signed headers, and the API refuses requests that
     * don't carry the secret (only the web app can talk to it). Generate: openssl rand -hex 32
     */
    PROXY_SECRET: z.string().min(32).optional(),
    /** Secret for analytics hashes and newsletter unsubscribe links. openssl rand -hex 32 */
    APP_SECRET: z.string().min(32).default('dev-only-app-secret-change-me-in-production-0000'),
    /** Public URL of the website, used in links inside emails. */
    PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),

    // ── Email (newsletter) ──
    /**
     * How mail is sent. "smtp" (e.g. Zoho), or an HTTPS API: "resend" / "brevo". Use an API on
     * hosts that block SMTP ports (Render's free plan blocks 465/587). "none" disables sending.
     */
    MAIL_PROVIDER: z.enum(['none', 'smtp', 'resend', 'brevo']).optional(),
    /** API key for MAIL_PROVIDER=resend or brevo. */
    MAIL_API_KEY: z.string().default(''),
    SMTP_HOST: z.string().default(''),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
    /** true = TLS from the start (port 465); false = STARTTLS (port 587). */
    SMTP_SECURE: booleanString.default(true),
    SMTP_USER: z.string().default(''),
    SMTP_PASSWORD: z.string().default(''),
    MAIL_FROM: z.string().default('Strativu Community <community@strativu.com>'),
    MAIL_REPLY_TO: z.string().default('contact@strativu.com'),
    /** Pause between newsletter emails, to stay under the mail provider's sending limits. */
    MAIL_SEND_DELAY_MS: z.coerce.number().int().min(0).max(60_000).default(1500),

    // ── Data retention (days). Old rows are deleted automatically. ──
    PAGE_VIEW_RETENTION_DAYS: z.coerce.number().int().min(7).max(3650).default(400),
    AUTH_EVENT_RETENTION_DAYS: z.coerce.number().int().min(7).max(3650).default(365),
    AUDIT_LOG_RETENTION_DAYS: z.coerce.number().int().min(30).max(3650).default(730),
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
    if (env.NODE_ENV === 'production' && env.APP_SECRET.startsWith('dev-only-')) {
      ctx.addIssue({
        code: 'custom',
        path: ['APP_SECRET'],
        message: 'Set APP_SECRET in production (openssl rand -hex 32).',
      });
    }
    if ((env.MAIL_PROVIDER === 'resend' || env.MAIL_PROVIDER === 'brevo') && !env.MAIL_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['MAIL_API_KEY'],
        message: `MAIL_PROVIDER=${env.MAIL_PROVIDER} needs MAIL_API_KEY.`,
      });
    }
    if (env.SMTP_HOST && (!env.SMTP_USER || !env.SMTP_PASSWORD)) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMTP_USER'],
        message: 'SMTP_HOST is set, so SMTP_USER and SMTP_PASSWORD are required too.',
      });
    }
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

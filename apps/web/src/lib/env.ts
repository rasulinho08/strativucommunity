import { z } from 'zod';

/**
 * Public (browser-exposed) configuration. NEXT_PUBLIC_* values are inlined at build time,
 * so each one must be referenced literally here for Next.js to replace it.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

/**
 * The browser always calls the API through this site's own /api/v1 path (proxied to the API
 * by next.config.ts), so the session cookie is first-party and no CORS is involved.
 */
export const API_PATH = '/api/v1';

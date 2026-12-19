import 'server-only';
import { z } from 'zod';

/** Server-only configuration (never sent to the browser). */
export const serverEnv = z
  .object({
    /** Where the Next.js server reaches the API (proxy target and server-side fetches). */
    API_INTERNAL_URL: z.url().default('http://localhost:4000'),
    /**
     * Same value as the API's PROXY_SECRET. With it, the API trusts the visitor IP and country
     * this server forwards, and refuses requests that don't come from here.
     */
    PROXY_SECRET: z.string().min(32).optional(),
  })
  .parse({
    API_INTERNAL_URL: process.env.API_INTERNAL_URL,
    PROXY_SECRET: process.env.PROXY_SECRET || undefined,
  });

export const apiBaseUrl = `${serverEnv.API_INTERNAL_URL.replace(/\/$/, '')}/api/v1`;

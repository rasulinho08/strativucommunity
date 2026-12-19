import 'server-only';
import { z } from 'zod';

/** Server-only configuration (never sent to the browser). */
export const serverEnv = z
  .object({
    /** Where the Next.js server reaches the API (proxy target and server-side fetches). */
    API_INTERNAL_URL: z.url().default('http://localhost:4000'),
  })
  .parse({ API_INTERNAL_URL: process.env.API_INTERNAL_URL });

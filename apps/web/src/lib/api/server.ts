import 'server-only';
import { SESSION_COOKIE } from '@strativu/shared';
import { cookies, headers } from 'next/headers';
import { serverEnv } from '@/lib/server-env';
import { apiRequest, type RequestOptions } from './client';

/**
 * API call from a Server Component / Route Handler, on behalf of the visitor: forwards their
 * session cookie straight to the API (no browser, no proxy hop).
 *
 * Also forwards the visitor's X-Forwarded-For (set by the public reverse proxy). Without it the
 * API would see every visitor as this server's IP and per-IP rate limits would be shared by
 * everyone.
 */
export async function serverApi<TResponse, TBody = undefined>(
  path: `/${string}`,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const [cookieStore, incoming] = await Promise.all([cookies(), headers()]);
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const forwardedFor = incoming.get('x-forwarded-for');

  return apiRequest<TResponse, TBody>(
    path,
    {
      ...options,
      headers: {
        ...options.headers,
        ...(token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {}),
        ...(forwardedFor ? { 'X-Forwarded-For': forwardedFor } : {}),
      },
    },
    `${serverEnv.API_INTERNAL_URL.replace(/\/$/, '')}/api/v1`,
  );
}

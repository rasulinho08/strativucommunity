import 'server-only';
import { SESSION_COOKIE } from '@strativu/shared';
import { cookies, headers } from 'next/headers';
import { apiBaseUrl } from '@/lib/server-env';
import { clientHeaders } from './forwarding';
import { apiRequest, type RequestOptions } from './client';

/**
 * API call from a Server Component / Route Handler, on behalf of the visitor: forwards their
 * session cookie straight to the API (no browser, no proxy hop).
 *
 * Also forwards the visitor's IP / country (signed with PROXY_SECRET) and User-Agent. Without
 * them the API would see every visitor as this server and per-IP rate limits would be shared by
 * everyone.
 */
export async function serverApi<TResponse, TBody = undefined>(
  path: `/${string}`,
  options: RequestOptions<TBody> = {},
): Promise<TResponse> {
  const [cookieStore, incoming] = await Promise.all([cookies(), headers()]);
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const userAgent = incoming.get('user-agent');

  return apiRequest<TResponse, TBody>(
    path,
    {
      ...options,
      headers: {
        ...options.headers,
        ...clientHeaders(incoming),
        ...(userAgent ? { 'User-Agent': userAgent } : {}),
        ...(token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {}),
      },
    },
    apiBaseUrl,
  );
}

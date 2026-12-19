import 'server-only';
import { apiBaseUrl, serverEnv } from '@/lib/server-env';

/**
 * Cached public read (no cookies), for pages that should stay fast and static-ish (home page
 * sections, lists). Returns null when the API can't be reached so the page still renders.
 */
export async function publicApi<T>(path: `/${string}`, revalidate = 300): Promise<T | null> {
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      headers: {
        Accept: 'application/json',
        ...(serverEnv.PROXY_SECRET ? { 'x-strativu-proxy': serverEnv.PROXY_SECRET } : {}),
      },
      next: { revalidate },
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    return null;
  }
}

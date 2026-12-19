import 'server-only';
import { isIP } from 'node:net';
import { serverEnv } from '@/lib/server-env';

/**
 * The visitor's IP as reported by the edge in front of this server: Vercel and most reverse
 * proxies put the original client first in X-Forwarded-For (Vercel overwrites the header, so
 * it can't be spoofed there).
 */
export function visitorIp(headers: Headers): string | null {
  const candidates = [headers.get('x-real-ip'), headers.get('x-forwarded-for')?.split(',')[0]].map(
    (value) => value?.trim(),
  );
  return candidates.find((value): value is string => !!value && isIP(value) !== 0) ?? null;
}

export function visitorCountry(headers: Headers): string | null {
  const value = headers.get('x-vercel-ip-country') ?? headers.get('cf-ipcountry');
  return value && /^[A-Za-z]{2}$/.test(value) ? value.toUpperCase() : null;
}

/** Headers that tell the API who the visitor is, signed with PROXY_SECRET. */
export function clientHeaders(incoming: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  const ip = visitorIp(incoming);
  const country = visitorCountry(incoming);
  if (serverEnv.PROXY_SECRET) result['x-strativu-proxy'] = serverEnv.PROXY_SECRET;
  if (ip) {
    result['x-client-ip'] = ip;
    // Without a secret the API falls back to X-Forwarded-For (TRUST_PROXY hops).
    result['x-forwarded-for'] = ip;
  }
  if (country) result['x-client-country'] = country;
  return result;
}

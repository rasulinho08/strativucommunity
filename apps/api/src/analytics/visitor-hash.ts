import { createHmac } from 'node:crypto';

/** UTC day key, e.g. "2026-12-19". */
export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Anonymous daily visitor id: HMAC(secret + day, IP + User-Agent + site). The key changes
 * every UTC day, so the same person gets a different id tomorrow and cannot be followed over
 * time; the raw IP is never stored. (The approach Plausible and Fathom use.)
 */
export function visitorHash(secret: string, date: Date, ip: string, userAgent: string): string {
  const dailyKey = createHmac('sha256', secret)
    .update(`visitor:${dayKey(date)}`)
    .digest();
  return createHmac('sha256', dailyKey).update(`${ip}\n${userAgent}`).digest('hex');
}

/** Host of the referrer, without "www.", or null when it is empty, internal or invalid. */
export function referrerHost(referrer: string | undefined, ownHosts: string[]): string | null {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (ownHosts.some((own) => host === own || host.endsWith(`.${own}`))) return null;
    return host.slice(0, 255);
  } catch {
    return null;
  }
}

/** Strip trailing slash and collapse the path so "/az/blog/" and "/az/blog" count together. */
export function normalisePath(path: string): string {
  const trimmed = path.replace(/\/{2,}/g, '/').replace(/(.)\/+$/, '$1');
  return trimmed.slice(0, 300);
}

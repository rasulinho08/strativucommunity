import { HttpStatus } from '@nestjs/common';
import { ApiException } from '#/common/api.exception.js';

const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 8_000;
const MAX_BYTES = 2_000_000;
const USER_AGENT =
  'Mozilla/5.0 (compatible; StrativuCommunityBot/1.0; +https://community.strativu.com)';

/** True for `domain` itself and any subdomain of it. */
export function hostMatches(hostname: string, domains: readonly string[]): boolean {
  const host = hostname.toLowerCase();
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

/** Parse and check an https URL against an allowlist of domains. Throws BLOG_IMPORT_FAILED. */
export function assertAllowedUrl(raw: string, domains: readonly string[]): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw importFailed('That is not a valid link.');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw importFailed('Only plain https links are allowed.');
  }
  if (!hostMatches(url.hostname, domains)) {
    throw importFailed(`Links from ${url.hostname} are not allowed here.`);
  }
  return url;
}

export function importFailed(message: string): ApiException {
  return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, 'BLOG_IMPORT_FAILED', message);
}

export interface FetchedPage {
  status: number;
  url: string;
  text: string;
}

/**
 * GET a page from an allowlisted host only (SSRF protection: the API server must never be
 * made to fetch internal addresses). Redirects are followed by hand so every hop is checked
 * against the allowlist; the body is capped in size and time.
 */
export async function fetchAllowed(
  rawUrl: string,
  domains: readonly string[],
  accept: string,
): Promise<FetchedPage> {
  let url = assertAllowedUrl(rawUrl, domains);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': USER_AGENT, accept },
      });
    } catch {
      throw importFailed(`Could not reach ${url.hostname}.`);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw importFailed('The site redirected without saying where.');
      url = assertAllowedUrl(new URL(location, url).toString(), domains);
      continue;
    }
    return { status: response.status, url: url.toString(), text: await readCapped(response) };
  }
  throw importFailed('Too many redirects.');
}

async function readCapped(response: Response): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw importFailed('The page is too large.');
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

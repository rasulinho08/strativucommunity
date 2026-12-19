import { canonicalUrl } from './medium-feed.js';
import { assertAllowedUrl, fetchAllowed } from './safe-fetch.js';

export const LINKEDIN_DOMAINS = ['linkedin.com', 'lnkd.in'] as const;

export interface LinkPreview {
  title: string | null;
  description: string | null;
  image: string | null;
}

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      return safeCodePoint(Number.parseInt(entity.slice(2), 16), match);
    }
    if (entity.startsWith('#')) return safeCodePoint(Number.parseInt(entity.slice(1), 10), match);
    return NAMED[entity.toLowerCase()] ?? match;
  });
}

function safeCodePoint(code: number, fallback: string): string {
  return Number.isInteger(code) && code > 0 && code <= 0x10ffff
    ? String.fromCodePoint(code)
    : fallback;
}

/** `<meta property|name="key" content="…">` in either attribute order. */
function metaContent(html: string, key: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs = new Map<string, string>();
    for (const m of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      attrs.set(m[1]!.toLowerCase(), m[3] ?? m[4] ?? '');
    }
    const name = (attrs.get('property') ?? attrs.get('name') ?? '').toLowerCase();
    const content = attrs.get('content');
    if (name === key && content) return decodeEntities(content).trim() || null;
  }
  return null;
}

export function parsePreview(html: string): LinkPreview {
  const head = html.slice(0, 200_000);
  const image = metaContent(head, 'og:image');
  return {
    title: metaContent(head, 'og:title') ?? metaContent(head, 'twitter:title'),
    description: metaContent(head, 'og:description') ?? metaContent(head, 'description'),
    image: image && image.startsWith('https://') && image.length <= 500 ? image : null,
  };
}

/** The post URL without share tracking parameters, used to detect duplicates. */
export function linkId(raw: string): string {
  assertAllowedUrl(raw, LINKEDIN_DOMAINS);
  return canonicalUrl(raw) ?? raw;
}

/**
 * Title / description / image of a LinkedIn page from its Open Graph tags. LinkedIn often
 * refuses automated readers, so a failure here is normal: the caller falls back to what the
 * admin typed in.
 */
export async function fetchLinkPreview(url: string): Promise<LinkPreview | null> {
  try {
    const page = await fetchAllowed(url, LINKEDIN_DOMAINS, 'text/html,application/xhtml+xml');
    if (page.status !== 200) return null;
    return parsePreview(page.text);
  } catch {
    return null;
  }
}

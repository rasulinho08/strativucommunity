import { XMLParser } from 'fast-xml-parser';
import TurndownService from 'turndown';
import { assertAllowedUrl, fetchAllowed, importFailed } from './safe-fetch.js';

export const MEDIUM_DOMAINS = ['medium.com'] as const;

export interface MediumArticle {
  title: string;
  /** Canonical article URL without tracking parameters. */
  url: string;
  author: string | null;
  publishedAt: Date | null;
  /** Markdown converted from the article HTML. */
  content: string;
  excerpt: string;
  coverImageUrl: string | null;
}

/**
 * Where the feed of a Medium author or publication lives. Accepts "@handle", "handle",
 * a profile / publication / article URL, a "name.medium.com" blog or a feed URL.
 */
export function mediumFeedUrl(input: string): string {
  const value = input.trim();
  if (!/^https?:\/\//i.test(value)) {
    const handle = value.replace(/^@/, '');
    if (!/^[A-Za-z0-9._-]{2,100}$/.test(handle))
      throw importFailed('Enter a Medium handle or link.');
    return `https://medium.com/feed/@${handle}`;
  }

  const url = assertAllowedUrl(value.replace(/^http:/i, 'https:'), MEDIUM_DOMAINS);
  const segments = url.pathname.split('/').filter(Boolean);
  if (url.hostname !== 'medium.com' && url.hostname !== 'www.medium.com') {
    // name.medium.com
    return `https://${url.hostname}/feed`;
  }
  if (segments[0] === 'feed' && segments[1]) return `https://medium.com/feed/${segments[1]}`;
  if (segments[0]) return `https://medium.com/feed/${segments[0]}`;
  throw importFailed('Enter a link to a Medium profile or publication.');
}

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});
turndown.remove(['script', 'style', 'iframe', 'noscript']);
// Medium appends a 1px tracking image to every feed item.
turndown.addRule('trackingPixel', {
  filter: (node) =>
    node.nodeName === 'IMG' && (node.getAttribute('src') ?? '').includes('medium.com/_/stat'),
  replacement: () => '',
});

const parser = new XMLParser({
  ignoreAttributes: false,
  isArray: (name) => name === 'item',
  // Article bodies are HTML inside CDATA; entities must stay as the author wrote them.
  processEntities: true,
  trimValues: true,
});

function text(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (typeof value === 'number') return String(value);
  if (value && typeof value === 'object' && '#text' in value) return text(value['#text']);
  return null;
}

/** Canonical URL: no query string or fragment (Medium adds ?source=rss-…). */
export function canonicalUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, '')}`;
  } catch {
    return null;
  }
}

function httpsOrNull(raw: string | undefined): string | null {
  if (!raw || raw.length > 500) return null;
  return raw.startsWith('https://') ? raw : null;
}

/** First plain paragraph of the markdown, stripped of formatting, cut at a word boundary. */
export function excerptFrom(markdown: string, maxLength = 280): string {
  const paragraph = markdown
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .find((block) => block && !/^(#|!\[|>|```|[-*]\s|\d+\.\s)/.test(block));
  if (!paragraph) return '';
  const plain = paragraph
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).replace(/\s+\S*$/, '')}…`;
}

export function parseMediumFeed(xml: string): MediumArticle[] {
  let doc: { rss?: { channel?: Record<string, unknown> } };
  try {
    doc = parser.parse(xml) as typeof doc;
  } catch {
    throw importFailed('That is not a valid Medium feed.');
  }
  const channel = doc.rss?.channel;
  if (!channel) throw importFailed('That is not a valid Medium feed.');
  const channelTitle = text(channel['title']);
  const items = (channel['item'] ?? []) as Record<string, unknown>[];

  const articles: MediumArticle[] = [];
  for (const item of items) {
    const title = text(item['title']);
    const url = canonicalUrl(text(item['link']) ?? text(item['guid']) ?? '');
    if (!title || !url) continue;

    const html = text(item['content:encoded']) ?? '';
    const content = turndown.turndown(html).trim();
    const published = text(item['pubDate']);
    const date = published ? new Date(published) : null;
    const cover = /<img[^>]+src=["']([^"']+)["']/i.exec(html)?.[1];

    articles.push({
      title: title.slice(0, 200),
      url,
      author: text(item['dc:creator']) ?? channelTitle,
      publishedAt: date && !Number.isNaN(date.getTime()) ? date : null,
      content,
      excerpt: excerptFrom(content),
      coverImageUrl: httpsOrNull(cover),
    });
  }
  return articles;
}

/** Download and parse the feed of a Medium author or publication. */
export async function fetchMediumArticles(input: string): Promise<MediumArticle[]> {
  const page = await fetchAllowed(
    mediumFeedUrl(input),
    MEDIUM_DOMAINS,
    'application/rss+xml, application/xml;q=0.9, */*;q=0.5',
  );
  if (page.status === 404) throw importFailed('No Medium feed found for that name.');
  if (page.status !== 200) throw importFailed(`Medium answered with status ${page.status}.`);
  return parseMediumFeed(page.text);
}

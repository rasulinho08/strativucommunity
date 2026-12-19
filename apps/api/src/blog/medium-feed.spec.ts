import { describe, expect, it } from 'vitest';
import { canonicalUrl, excerptFrom, mediumFeedUrl, parseMediumFeed } from './medium-feed.js';

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:content="http://purl.org/rss/1.0/modules/content/" version="2.0">
  <channel>
    <title><![CDATA[Stories by Nihad on Medium]]></title>
    <item>
      <title><![CDATA[Kibertəhlükəsizliyə giriş]]></title>
      <link>https://medium.com/@nihad/kiber-123abc?source=rss-1------2</link>
      <guid isPermaLink="false">https://medium.com/p/123abc</guid>
      <dc:creator><![CDATA[Nihad T]]></dc:creator>
      <pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate>
      <content:encoded><![CDATA[<figure><img src="https://cdn-images-1.medium.com/max/1024/cover.png"></figure><h3>Başlıq</h3><p>Birinci <b>abzas</b> və <a href="https://example.com">link</a>.</p><script>alert(1)</script><img src="https://medium.com/_/stat?event=post.clientViewed&referrerSource=full_rss" width="1" height="1">]]></content:encoded>
    </item>
    <item>
      <title>No link here</title>
    </item>
  </channel>
</rss>`;

describe('mediumFeedUrl', () => {
  it.each([
    ['@nihad', 'https://medium.com/feed/@nihad'],
    ['nihad', 'https://medium.com/feed/@nihad'],
    ['https://medium.com/@nihad', 'https://medium.com/feed/@nihad'],
    ['https://medium.com/@nihad/some-article-123', 'https://medium.com/feed/@nihad'],
    ['https://medium.com/feed/@nihad', 'https://medium.com/feed/@nihad'],
    ['https://medium.com/strativu', 'https://medium.com/feed/strativu'],
    ['https://blog.medium.com/some-post', 'https://blog.medium.com/feed'],
  ])('%s → %s', (input, feed) => {
    expect(mediumFeedUrl(input)).toBe(feed);
  });

  it('rejects other hosts and junk', () => {
    expect(() => mediumFeedUrl('https://evil.example/@x')).toThrow();
    expect(() => mediumFeedUrl('x')).toThrow();
    expect(() => mediumFeedUrl('https://medium.com/')).toThrow();
  });
});

describe('parseMediumFeed', () => {
  it('turns feed items into markdown articles and skips broken ones', () => {
    const [article, ...rest] = parseMediumFeed(FEED);
    expect(rest).toHaveLength(0);
    expect(article).toBeDefined();
    expect(article!.title).toBe('Kibertəhlükəsizliyə giriş');
    expect(article!.url).toBe('https://medium.com/@nihad/kiber-123abc');
    expect(article!.author).toBe('Nihad T');
    expect(article!.publishedAt?.toISOString()).toBe('2026-12-14T10:00:00.000Z');
    expect(article!.coverImageUrl).toBe('https://cdn-images-1.medium.com/max/1024/cover.png');
    expect(article!.content).toContain('### Başlıq');
    expect(article!.content).toContain('[link](https://example.com)');
    expect(article!.excerpt).toBe('Birinci abzas və link.');
  });

  it('drops scripts and the tracking pixel', () => {
    const [article] = parseMediumFeed(FEED);
    expect(article!.content).not.toContain('alert(1)');
    expect(article!.content).not.toContain('/_/stat');
  });

  it('rejects documents that are not feeds', () => {
    expect(() => parseMediumFeed('<html><body>nope</body></html>')).toThrow();
  });
});

describe('canonicalUrl / excerptFrom', () => {
  it('removes query and trailing slash and refuses http', () => {
    expect(canonicalUrl('https://medium.com/@a/b-1/?source=rss')).toBe('https://medium.com/@a/b-1');
    expect(canonicalUrl('http://medium.com/@a/b-1')).toBeNull();
  });

  it('uses the first plain paragraph and shortens at a word boundary', () => {
    expect(excerptFrom('# Title\n\n![img](x)\n\nFirst *para*.\n\nSecond.')).toBe('First para.');
    const long = excerptFrom(`${'word '.repeat(100)}`, 50);
    expect(long.length).toBeLessThanOrEqual(51);
    expect(long.endsWith('…')).toBe(true);
  });
});

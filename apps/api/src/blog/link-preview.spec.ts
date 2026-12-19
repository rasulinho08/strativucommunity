import { describe, expect, it } from 'vitest';
import { linkId, parsePreview } from './link-preview.js';

describe('parsePreview', () => {
  it('reads Open Graph tags in either attribute order and decodes entities', () => {
    const html = `<head>
      <meta property="og:title" content="Yeni &amp; maraqlı &#39;post&#39;">
      <meta content="Qısa təsvir" property="og:description">
      <meta property="og:image" content="https://media.licdn.com/dms/image/x.jpg">
    </head>`;
    expect(parsePreview(html)).toEqual({
      title: "Yeni & maraqlı 'post'",
      description: 'Qısa təsvir',
      image: 'https://media.licdn.com/dms/image/x.jpg',
    });
  });

  it('ignores non-https images and returns nulls when tags are missing', () => {
    expect(
      parsePreview('<meta property="og:image" content="http://x.example/a.png">').image,
    ).toBeNull();
    expect(parsePreview('<html></html>')).toEqual({ title: null, description: null, image: null });
  });
});

describe('linkId', () => {
  it('strips share tracking from LinkedIn URLs', () => {
    expect(linkId('https://www.linkedin.com/posts/nihad_abc-123/?utm_source=share&rcm=x')).toBe(
      'https://www.linkedin.com/posts/nihad_abc-123',
    );
  });

  it('refuses other hosts', () => {
    expect(() => linkId('https://example.com/posts/1')).toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { emailLayout, markdownToEmailHtml, markdownToText } from './templates.js';

describe('markdownToEmailHtml', () => {
  it('renders Markdown and shows raw HTML as text', () => {
    const html = markdownToEmailHtml('# Salam\n\n**Bold** <script>alert(1)</script>');
    expect(html).toContain('<h1>Salam</h1>');
    expect(html).toContain('<strong>Bold</strong>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('drops javascript: links and non-https images', () => {
    const html = markdownToEmailHtml(
      '[x](javascript:alert(1)) ![i](http://a/b.png) [ok](https://a.example)',
    );
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('http://a/b.png');
    expect(html).toContain('href="https://a.example"');
  });
});

describe('markdownToText / emailLayout', () => {
  it('keeps link targets in the text version', () => {
    expect(markdownToText('See [site](https://x.example) **now**')).toBe(
      'See site (https://x.example) now',
    );
  });

  it('includes the unsubscribe link and escapes the preheader', () => {
    const html = emailLayout({
      language: 'en',
      siteUrl: 'https://community.strativu.com',
      preheader: '<b>hi</b>',
      bodyHtml: '<p>x</p>',
      unsubscribeUrl: 'https://community.strativu.com/en/newsletter/unsubscribe?token=abc',
    });
    expect(html).toContain('Unsubscribe');
    expect(html).toContain('token=abc');
    expect(html).toContain('&lt;b&gt;hi&lt;/b&gt;');
  });
});

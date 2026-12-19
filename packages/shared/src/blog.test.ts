import { describe, expect, it } from 'vitest';
import {
  adminBlogPostInputSchema,
  adminBlogPostUpdateSchema,
  importLinkSchema,
  importMediumSchema,
} from './blog.js';

const post = {
  title: '  Birinci yazı ',
  language: 'az',
  authorName: 'Nihad Taghiyev',
  content: '# Salam',
} as const;

describe('adminBlogPostInputSchema', () => {
  it('trims, fills defaults and leaves the slug to the server', () => {
    const parsed = adminBlogPostInputSchema.parse({ ...post, slug: '  ' });
    expect(parsed).toMatchObject({
      title: 'Birinci yazı',
      slug: undefined,
      excerpt: '',
      coverImageUrl: null,
      externalUrl: null,
      status: 'draft',
      source: 'native',
    });
  });

  it('treats an empty cover URL as not set and rejects non-https URLs', () => {
    expect(adminBlogPostInputSchema.parse({ ...post, coverImageUrl: '' }).coverImageUrl).toBeNull();
    expect(
      adminBlogPostInputSchema.safeParse({ ...post, coverImageUrl: 'http://x.example/a.png' })
        .success,
    ).toBe(false);
    expect(
      adminBlogPostInputSchema.safeParse({ ...post, coverImageUrl: 'javascript:alert(1)' }).success,
    ).toBe(false);
  });

  it('requires text for native posts and a link for imported ones', () => {
    expect(adminBlogPostInputSchema.safeParse({ ...post, content: '  ' }).success).toBe(false);
    expect(
      adminBlogPostInputSchema.safeParse({ ...post, source: 'linkedin', content: '' }).success,
    ).toBe(false);
    expect(
      adminBlogPostInputSchema.safeParse({
        ...post,
        source: 'linkedin',
        content: '',
        externalUrl: 'https://www.linkedin.com/posts/abc',
      }).success,
    ).toBe(true);
  });

  it('rejects slugs that are not lowercase words with hyphens', () => {
    expect(adminBlogPostInputSchema.safeParse({ ...post, slug: 'Bad Slug' }).success).toBe(false);
    expect(adminBlogPostInputSchema.safeParse({ ...post, slug: 'good-slug-2' }).success).toBe(true);
  });
});

describe('adminBlogPostUpdateSchema', () => {
  it('does not add defaults for fields that are absent (a PATCH must not reset them)', () => {
    const parsed = adminBlogPostUpdateSchema.parse({ title: 'Yeni başlıq' });
    expect(parsed.title).toBe('Yeni başlıq');
    expect(parsed.status).toBeUndefined();
    expect(parsed.excerpt).toBeUndefined();
    expect(parsed.content).toBeUndefined();
    expect(parsed.coverImageUrl).toBeUndefined();
    expect(parsed.externalUrl).toBeUndefined();
  });

  it('allows clearing the cover with an empty string', () => {
    expect(adminBlogPostUpdateSchema.parse({ coverImageUrl: '' }).coverImageUrl).toBeNull();
  });

  it('rejects an empty update', () => {
    expect(adminBlogPostUpdateSchema.safeParse({}).success).toBe(false);
  });
});

describe('import schemas', () => {
  it('imports as drafts unless told to publish', () => {
    expect(importMediumSchema.parse({ source: '@nihad' }).publish).toBe(false);
    expect(importLinkSchema.parse({ url: 'https://www.linkedin.com/posts/x' }).publish).toBe(false);
  });

  it('accepts manual title and treats blank fields as missing', () => {
    const parsed = importLinkSchema.parse({
      url: 'https://www.linkedin.com/posts/x',
      title: '',
      authorName: ' ',
    });
    expect(parsed.title).toBeUndefined();
    expect(parsed.authorName).toBeUndefined();
  });
});

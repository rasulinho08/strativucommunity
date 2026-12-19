import { describe, expect, it } from 'vitest';
import { slugify, uniqueSlug } from './slug.js';

describe('slugify', () => {
  it('maps Azerbaijani letters to ASCII', () => {
    expect(slugify('Şəbəkə təhlükəsizliyi: ğ, ı, ö, ü, ç!')).toBe(
      'sebeke-tehlukesizliyi-g-i-o-u-c',
    );
  });

  it('collapses punctuation and trims hyphens', () => {
    expect(slugify('  --Hello,   World!!  ')).toBe('hello-world');
  });

  it('never returns something shorter than the shared slug rule allows', () => {
    expect(slugify('!!!')).toBe('post');
    expect(slugify('AI')).toBe('ai-post');
  });

  it('cuts long titles without a trailing hyphen', () => {
    const slug = slugify(`${'word '.repeat(40)}`, 20);
    expect(slug.length).toBeLessThanOrEqual(20);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('uniqueSlug', () => {
  it('appends the first free number', () => {
    expect(uniqueSlug('hello', new Set())).toBe('hello');
    expect(uniqueSlug('hello', new Set(['hello']))).toBe('hello-2');
    expect(uniqueSlug('hello', new Set(['hello', 'hello-2']))).toBe('hello-3');
  });
});

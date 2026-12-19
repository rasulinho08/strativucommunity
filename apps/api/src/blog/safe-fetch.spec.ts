import { describe, expect, it } from 'vitest';
import { assertAllowedUrl, hostMatches } from './safe-fetch.js';

const DOMAINS = ['medium.com'] as const;

describe('hostMatches', () => {
  it('accepts the domain and its subdomains only', () => {
    expect(hostMatches('medium.com', DOMAINS)).toBe(true);
    expect(hostMatches('nihad.medium.com', DOMAINS)).toBe(true);
    expect(hostMatches('MEDIUM.com', DOMAINS)).toBe(true);
    expect(hostMatches('evilmedium.com', DOMAINS)).toBe(false);
    expect(hostMatches('medium.com.evil.example', DOMAINS)).toBe(false);
  });
});

describe('assertAllowedUrl', () => {
  it('accepts https links on allowed hosts', () => {
    expect(assertAllowedUrl('https://medium.com/feed/@x', DOMAINS).hostname).toBe('medium.com');
  });

  it.each([
    'http://medium.com/feed/@x',
    'https://medium.com@evil.example/',
    'https://user:pass@medium.com/',
    'https://medium.com:8443/',
    'https://127.0.0.1/',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/',
    'file:///etc/passwd',
    'not a url',
  ])('rejects %s', (url) => {
    expect(() => assertAllowedUrl(url, DOMAINS)).toThrow();
  });
});

import { describe, expect, it } from 'vitest';
import { normalisePath, referrerHost, visitorHash } from './visitor-hash.js';

const SECRET = 'x'.repeat(40);

describe('visitorHash', () => {
  it('is stable within a UTC day and changes the next day', () => {
    const a = visitorHash(SECRET, new Date('2026-12-19T01:00:00Z'), '1.2.3.4', 'UA');
    const b = visitorHash(SECRET, new Date('2026-12-19T23:59:00Z'), '1.2.3.4', 'UA');
    const c = visitorHash(SECRET, new Date('2026-12-20T00:00:01Z'), '1.2.3.4', 'UA');
    expect(a).toBe(b);
    expect(c).not.toBe(a);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });

  it('differs per IP, per User-Agent and per secret, and never contains the IP', () => {
    const day = new Date('2026-12-19T12:00:00Z');
    const base = visitorHash(SECRET, day, '1.2.3.4', 'UA');
    expect(visitorHash(SECRET, day, '1.2.3.5', 'UA')).not.toBe(base);
    expect(visitorHash(SECRET, day, '1.2.3.4', 'UA2')).not.toBe(base);
    expect(visitorHash('y'.repeat(40), day, '1.2.3.4', 'UA')).not.toBe(base);
    expect(base).not.toContain('1.2.3.4');
  });
});

describe('referrerHost', () => {
  const own = ['community.strativu.com', 'localhost'];
  it('keeps external hosts without www and drops our own', () => {
    expect(referrerHost('https://www.google.com/search?q=x', own)).toBe('google.com');
    expect(referrerHost('https://community.strativu.com/az/blog', own)).toBeNull();
    expect(referrerHost('http://localhost:3000/', own)).toBeNull();
    expect(referrerHost('android-app://com.linkedin', own)).toBeNull();
    expect(referrerHost('nonsense', own)).toBeNull();
    expect(referrerHost(undefined, own)).toBeNull();
  });
});

describe('normalisePath', () => {
  it('drops trailing slashes and repeated slashes', () => {
    expect(normalisePath('/az/blog/')).toBe('/az/blog');
    expect(normalisePath('//az//blog')).toBe('/az/blog');
    expect(normalisePath('/')).toBe('/');
  });
});

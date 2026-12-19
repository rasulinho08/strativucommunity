import { describe, expect, it } from 'vitest';
import { maskIp } from './client-context.js';
import { parseUserAgent } from './user-agent.js';

describe('parseUserAgent', () => {
  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
      { device: 'desktop', browser: 'Chrome', os: 'Windows' },
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
      { device: 'mobile', browser: 'Safari', os: 'iOS' },
    ],
    [
      'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0 Mobile Safari/537.36',
      { device: 'mobile', browser: 'Samsung Internet', os: 'Android' },
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0',
      { device: 'desktop', browser: 'Edge', os: 'Windows' },
    ],
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:133.0) Gecko/20100101 Firefox/133.0',
      { device: 'desktop', browser: 'Firefox', os: 'macOS' },
    ],
    [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      { device: 'bot', browser: null, os: null },
    ],
    ['curl/8.5.0', { device: 'bot', browser: null, os: null }],
  ])('%s', (ua, expected) => {
    expect(parseUserAgent(ua)).toEqual(expected);
  });

  it('treats missing User-Agent as unknown', () => {
    expect(parseUserAgent(undefined).device).toBe('unknown');
  });
});

describe('maskIp', () => {
  it('zeroes the last IPv4 octet and cuts IPv6 to /48', () => {
    expect(maskIp('85.132.10.77')).toBe('85.132.10.0');
    expect(maskIp('::ffff:85.132.10.77')).toBe('85.132.10.0');
    expect(maskIp('2a02:4780:10:5be::1')).toBe('2a02:4780:10::');
    expect(maskIp('not-an-ip')).toBeNull();
    expect(maskIp(null)).toBeNull();
  });
});

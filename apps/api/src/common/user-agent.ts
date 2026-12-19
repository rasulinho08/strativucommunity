import type { ClientSummary, DeviceType } from '@strativu/shared';

const BOT =
  /bot|crawl|spider|slurp|facebookexternalhit|embedly|quora link|whatsapp|telegrambot|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|axios|node-fetch|go-http-client|okhttp|java\//i;

const BROWSERS: [RegExp, string][] = [
  [/edg(e|a|ios)?\//i, 'Edge'],
  [/opr\/|opera/i, 'Opera'],
  [/yabrowser/i, 'Yandex'],
  [/samsungbrowser/i, 'Samsung Internet'],
  [/firefox|fxios/i, 'Firefox'],
  [/crios|chrome|chromium/i, 'Chrome'],
  [/safari/i, 'Safari'],
];

const SYSTEMS: [RegExp, string][] = [
  [/windows nt/i, 'Windows'],
  [/iphone|ipad|ipod/i, 'iOS'],
  [/android/i, 'Android'],
  [/cros/i, 'ChromeOS'],
  [/mac os x|macintosh/i, 'macOS'],
  [/linux/i, 'Linux'],
];

/** Small, dependency-free User-Agent reading: device class, browser family and OS family. */
export function parseUserAgent(ua: string | undefined, screenWidth?: number): ClientSummary {
  if (!ua) return { device: 'unknown', browser: null, os: null };
  if (BOT.test(ua)) return { device: 'bot', browser: null, os: null };

  const browser = BROWSERS.find(([re]) => re.test(ua))?.[1] ?? null;
  const os = SYSTEMS.find(([re]) => re.test(ua))?.[1] ?? null;

  let device: DeviceType = 'desktop';
  if (/ipad|tablet|kindle|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) {
    device = 'tablet';
  } else if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) {
    device = 'mobile';
  } else if (
    /macintosh/i.test(ua) &&
    screenWidth !== undefined &&
    screenWidth > 0 &&
    screenWidth <= 1366 &&
    /safari/i.test(ua) &&
    !/chrome/i.test(ua)
  ) {
    // iPadOS Safari reports itself as a Mac; a touch-sized screen gives it away.
    device = screenWidth <= 1024 ? 'tablet' : 'desktop';
  }
  return { device, browser, os };
}

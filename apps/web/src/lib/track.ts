import type { TrackEventName } from '@strativu/shared';
import { API_PATH } from '@/lib/env';

/**
 * Record a UI event (cookie-free, first-party). Fire-and-forget; skipped with Do Not Track or
 * Global Privacy Control, like page views.
 */
export function track(
  name: TrackEventName,
  props: Record<string, string | number | boolean> = {},
): void {
  if (typeof window === 'undefined') return;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return;
  void fetch(`${API_PATH}/analytics/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, path: window.location.pathname, props }),
    keepalive: true,
    credentials: 'same-origin',
  }).catch(() => undefined);
}

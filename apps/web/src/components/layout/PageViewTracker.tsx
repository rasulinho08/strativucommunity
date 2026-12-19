'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { API_PATH } from '@/lib/env';
import { parseUtm } from '@/lib/utm';

/**
 * Sends one anonymous page view per navigation to our own API (cookie-free: nothing is stored
 * in the browser). Admin pages and visitors with Do Not Track / Global Privacy Control are
 * skipped; the API also drops bots.
 */
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || /^\/(az|en)\/admin(\/|$)/.test(pathname)) return;
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return;

    const body = JSON.stringify({
      path: pathname,
      referrer: document.referrer || undefined,
      language: document.documentElement.lang || undefined,
      screenWidth: window.screen?.width,
      ...parseUtm(window.location.search),
    });
    const url = `${API_PATH}/analytics/collect`;
    // keepalive lets the request finish even if the visitor leaves right away.
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}

'use client';

import { useEffect } from 'react';
import { rememberUtm } from '@/lib/utm';

/** Renders nothing. Stores the landing page's utm_* params for the join form. */
export function UtmCapture() {
  useEffect(() => {
    rememberUtm(window.location.search);
  }, []);
  return null;
}

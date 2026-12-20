'use client';

import { useEffect } from 'react';
import { usePathname } from '@/i18n/navigation';

/**
 * While a dark "night" section ([data-night]) sits under the sticky header, mark the page so
 * the header pill switches to its dark tones (globals.css). Nothing to do on other pages.
 */
export function HeaderTone() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const sections = [...document.querySelectorAll<HTMLElement>('[data-night]')];
    if (!sections.length) {
      delete root.dataset.headerTone;
      return;
    }
    const under = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) under.add(e.target);
          else under.delete(e.target);
        }
        if (under.size) root.dataset.headerTone = 'night';
        else delete root.dataset.headerTone;
      },
      // A thin band where the header sits.
      { rootMargin: '0px 0px -92% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      delete root.dataset.headerTone;
    };
  }, [pathname]);
  return null;
}

'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { usePathname } from '@/i18n/navigation';

const KEY = 'strativu:hide-seasonal';
const listeners = new Set<() => void>();
const read = () => {
  try {
    return window.localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Deterministic flakes so server and client render the same markup. */
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + ((i * 7) % 5),
  delay: -((i * 1.7) % 12),
  duration: 9 + ((i * 3) % 9),
  drift: ((i % 5) - 2) * 14,
}));

function Tree({ className, lights }: { className: string; lights: string[] }) {
  return (
    <svg viewBox="0 0 120 180" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tree-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1f9d6b" />
          <stop offset="1" stopColor="#0d6b49" />
        </linearGradient>
      </defs>
      <rect x="52" y="150" width="16" height="24" rx="3" fill="#7a4a2a" />
      <path
        d="M60 8 L100 70 H78 L108 112 H82 L114 152 H6 L38 112 H12 L42 70 H20 Z"
        fill="url(#tree-g)"
      />
      <path
        d="M60 2 l4.5 9.5 10.5 1.2-7.8 7 2.2 10.3L60 24.8 50.6 30l2.2-10.3-7.8-7 10.5-1.2Z"
        fill="#f5c542"
        className="seasonal-star"
      />
      {[
        [44, 64],
        [72, 78],
        [52, 96],
        [84, 104],
        [36, 118],
        [64, 124],
        [92, 138],
        [28, 140],
        [56, 142],
      ].map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r="4"
          fill={lights[i % lights.length]}
          className="seasonal-light"
          style={{ animationDelay: `${(i % 4) * 0.4}s` }}
        />
      ))}
    </svg>
  );
}

/**
 * New Year decoration, switched on in Admin → Site: two trees slide in from the sides, snow
 * falls. Decorative only (aria-hidden, no pointer events), hidden on narrow screens, frozen
 * with prefers-reduced-motion, and each visitor can turn it off.
 */
export function SeasonalDecor({ snow }: { snow: boolean }) {
  const t = useTranslations('seasonal');
  const hidden = useSyncExternalStore(subscribe, read, () => false);
  const pathname = usePathname();
  // Not on working screens (admin panel), and not once the visitor has hidden it.
  if (hidden || pathname.startsWith('/admin')) return null;
  const hide = () => {
    try {
      window.localStorage.setItem(KEY, '1');
    } catch {
      /* storage unavailable: hide for this page view only */
    }
    listeners.forEach((fn) => fn());
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 hidden overflow-hidden md:block"
      >
        {snow
          ? FLAKES.map((f, i) => (
              <span
                key={i}
                className="seasonal-flake absolute -top-4 rounded-full bg-white/90 shadow-[0_0_6px_rgb(255_255_255/0.8)] dark:bg-white/70"
                style={{
                  left: `${f.left}%`,
                  width: f.size,
                  height: f.size,
                  animationDelay: `${f.delay}s`,
                  animationDuration: `${f.duration}s`,
                  ['--drift' as string]: `${f.drift}px`,
                }}
              />
            ))
          : null}
        <Tree
          className="seasonal-tree-left absolute bottom-0 left-0 hidden h-48 w-auto opacity-95 2xl:block min-[1800px]:h-64"
          lights={['#ff5d73', '#f5c542', '#5ac8fa']}
        />
        <Tree
          className="seasonal-tree-right absolute right-0 bottom-0 hidden h-40 w-auto opacity-95 2xl:block min-[1800px]:h-56"
          lights={['#f5c542', '#5ac8fa', '#ff5d73']}
        />
      </div>
      <button
        type="button"
        onClick={hide}
        className="fixed bottom-4 left-4 z-30 hidden min-h-9 items-center gap-2 rounded-full border border-line bg-surface/90 px-4 text-xs text-fg-muted shadow-2 backdrop-blur hover:text-fg md:inline-flex"
      >
        <span aria-hidden="true">❄</span>
        {t('hide')}
      </button>
    </>
  );
}

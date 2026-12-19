'use client';

import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';
import { THEME_STORAGE_KEY } from './ThemeScript';

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

function isDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

/** Light / dark switch. The choice is kept in this browser only (localStorage, no cookie). */
export function ThemeToggle({ className }: { className?: string }) {
  const t = useTranslations('theme');
  // null on the server (it can't know the visitor's theme); follows <html class="dark"> after.
  const dark = useSyncExternalStore(subscribe, isDark, () => null);

  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // Private mode: the switch still works for this page.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? t('toLight') : t('toDark')}
      title={dark === null ? undefined : dark ? t('toLight') : t('toDark')}
      className={cn(
        'flex size-10 items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg',
        className,
      )}
    >
      {/* Both icons render; CSS shows the right one so there is no mismatch before mount. */}
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-[1.125rem] dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="hidden size-[1.125rem] dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}

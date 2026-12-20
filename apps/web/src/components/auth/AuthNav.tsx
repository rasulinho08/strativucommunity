'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { logout } from '@/lib/api';
import { useAuth } from './AuthProvider';

const btn =
  'inline-flex min-h-10 items-center rounded-xl px-4 text-sm font-semibold transition-colors';

/**
 * Signed out: a text "Log in" and one solid "Join". Signed in: the avatar opens a small menu
 * (dashboard, profile, admin, log out) instead of a row of buttons.
 */
export function AuthNav() {
  const t = useTranslations('header');
  const tProfile = useTranslations('profile');
  const pathname = usePathname();
  const router = useRouter();
  const { state, setUser } = useAuth();
  // Remembers the page the menu was opened on, so navigating closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean | ((v: boolean) => boolean)) =>
    setOpenOn((current) => {
      const next = typeof value === 'function' ? value(current === pathname) : value;
      return next ? pathname : null;
    });
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (state.status === 'loading') return <div aria-hidden="true" className="h-10 w-24 sm:w-40" />;

  if (state.status === 'signed-out') {
    const onAuthPage = pathname.startsWith('/signup') || pathname.startsWith('/login');
    return (
      <nav aria-label={t('accountNavLabel')} className="flex items-center gap-1">
        {pathname.startsWith('/login') ? null : (
          <Link href="/login" className={`${btn} text-fg-muted hover:text-fg`}>
            {t('login')}
          </Link>
        )}
        {onAuthPage ? null : (
          <Link
            href="/signup"
            className={`${btn} hidden bg-fg text-canvas shadow-[inset_0_-1px_0_rgb(0_0_0/0.15)] hover:opacity-90 sm:inline-flex`}
          >
            {t('join')}
          </Link>
        )}
      </nav>
    );
  }

  const { user } = state;
  const firstName = user.name.split(/\s+/)[0] ?? user.name;
  const item =
    'flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg';

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-10 items-center gap-2 rounded-xl p-1 pr-2 transition-colors hover:bg-surface-2 sm:pr-3"
      >
        <Avatar name={user.name} size="sm" />
        <span className="hidden max-w-28 truncate text-sm font-semibold sm:inline">
          {firstName}
        </span>
        <span className="sr-only">{t('accountMenu')}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-3.5 text-fg-subtle transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path
            d="M4 6l4 4 4-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-3"
        >
          <p className="truncate px-3 pt-2 pb-1 text-xs text-fg-subtle">{user.email}</p>
          <Link role="menuitem" href="/dashboard" className={item}>
            <Icon name="trend" className="size-4" />
            {t('dashboard')}
          </Link>
          <Link role="menuitem" href="/profile" className={item}>
            <Icon name="user" className="size-4" />
            {t('profile')}
          </Link>
          {user.role === 'admin' ? (
            <Link role="menuitem" href="/admin" className={item}>
              <Icon name="shield" className="size-4" />
              {t('admin')}
            </Link>
          ) : null}
          <div className="my-1 h-px bg-line" />
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={async () => {
              await logout().catch(() => undefined);
              setUser(null);
              router.replace('/');
            }}
          >
            <Icon name="logout" className="size-4" />
            {tProfile('logout')}
          </button>
        </div>
      ) : null}
    </div>
  );
}

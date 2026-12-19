'use client';

import { useTranslations } from 'next-intl';
import { Avatar } from '@/components/ui/Avatar';
import { buttonClasses, ButtonLink } from '@/components/ui/Button';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { useAuth } from './AuthProvider';

/**
 * Header account area. Signed out: "Log in" + "Join" (Join only from sm up; phones get the
 * page CTAs). Signed in: Admin link (admins, sm up) + avatar pill linking to the profile.
 */
export function AuthNav() {
  const t = useTranslations('header');
  const pathname = usePathname();
  const { state } = useAuth();

  if (state.status === 'loading') {
    // Reserve roughly the final width so the header doesn't jump when the session arrives.
    return <div aria-hidden="true" className="h-11 w-24 sm:w-44" />;
  }

  if (state.status === 'signed-out') {
    const onAuthPage = pathname.startsWith('/signup') || pathname.startsWith('/login');
    return (
      <nav aria-label={t('accountNavLabel')} className="flex items-center gap-2">
        {pathname.startsWith('/login') ? null : (
          <Link
            href="/login"
            className={cn(buttonClasses({ variant: 'secondary' }), 'max-[359px]:px-3')}
          >
            {t('login')}
          </Link>
        )}
        {onAuthPage ? null : (
          // Wrapper controls visibility so it can't conflict with the button's own display.
          <div className="hidden sm:block">
            <ButtonLink href="/signup">{t('join')}</ButtonLink>
          </div>
        )}
      </nav>
    );
  }

  const { user } = state;
  const firstName = user.name.split(/\s+/)[0] ?? user.name;
  return (
    <nav aria-label={t('accountNavLabel')} className="flex items-center gap-2">
      <div className="hidden sm:block">
        <Link
          href="/dashboard"
          aria-current={pathname.startsWith('/dashboard') ? 'page' : undefined}
          className={cn(
            buttonClasses({ variant: 'secondary' }),
            'aria-[current=page]:border-accent',
          )}
        >
          {t('dashboard')}
        </Link>
      </div>
      {user.role === 'admin' ? (
        // On phones the admin panel is reached from the profile page.
        <div className="hidden sm:block">
          <Link
            href="/admin"
            aria-current={pathname.startsWith('/admin') ? 'page' : undefined}
            className={cn(
              buttonClasses({ variant: 'secondary' }),
              'aria-[current=page]:border-accent',
            )}
          >
            {t('admin')}
          </Link>
        </div>
      ) : null}
      <Link
        href="/profile"
        aria-current={pathname.startsWith('/profile') ? 'page' : undefined}
        className={cn(
          'flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface/60 p-1 transition-colors',
          'hover:border-accent aria-[current=page]:border-accent sm:pr-4',
        )}
      >
        <Avatar name={user.name} size="sm" />
        {/* Accessible name = visible first name + "Profile" (WCAG 2.5.3: name contains the
            visible label). On phones only the avatar shows, so the name is "Profile". */}
        <span className="hidden max-w-32 truncate text-sm font-semibold sm:inline">
          {firstName}
        </span>
        <span className="sr-only"> {t('profile')}</span>
      </Link>
    </nav>
  );
}

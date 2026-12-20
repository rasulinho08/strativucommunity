'use client';

import { useTranslations } from 'next-intl';
import { AuthNav } from '@/components/auth/AuthNav';
import { Logo } from '@/components/brand/Logo';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { href: '/', key: 'home' },
  { href: '/events', key: 'events' },
  { href: '/mentorship', key: 'mentorship' },
  { href: '/members', key: 'members' },
  { href: '/blog', key: 'blog' },
] as const;

/**
 * Floating pill header, as on strativu.com. Fits 320px (WCAG 1.4.10): below md the nav moves
 * to a second row under the pill.
 */
export function SiteHeader() {
  const t = useTranslations('header');
  const tCommon = useTranslations('common');
  const pathname = usePathname();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const navLinks = NAV.map((item) => (
    <li key={item.href} className="shrink-0">
      <Link
        href={item.href}
        aria-current={isActive(item.href) ? 'page' : undefined}
        className={cn(
          'inline-flex min-h-10 items-center rounded-full px-4 whitespace-nowrap text-[0.9375rem] text-fg-muted transition-colors hover:text-fg',
          'aria-[current=page]:bg-surface-3/70 aria-[current=page]:text-fg',
        )}
      >
        {t(item.key)}
      </Link>
    </li>
  ));

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="header-pill mx-auto flex min-h-16 max-w-[72rem] items-center justify-between gap-2 rounded-full border border-line/70 bg-canvas/70 py-1.5 pr-2 pl-5 shadow-1 backdrop-blur-xl supports-[backdrop-filter]:bg-canvas/80 sm:pl-6">
        <Link href="/" aria-label={tCommon('logoHomeLabel')} className="shrink-0 rounded-md">
          <Logo height={28} priority className="h-5 w-auto min-[360px]:h-6 sm:h-7" />
        </Link>
        <nav aria-label={t('navLabel')} className="hidden lg:block">
          <ul className="flex items-center gap-1">{navLinks}</ul>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <AuthNav />
        </div>
      </div>
      <nav aria-label={t('navLabel')} className="header-pill mx-auto mt-2 max-w-[72rem] bg-transparent lg:hidden">
        <ul className="flex items-center gap-1 overflow-x-auto px-1 [scrollbar-width:none] min-[480px]:justify-center">
          {navLinks}
        </ul>
      </nav>
    </header>
  );
}

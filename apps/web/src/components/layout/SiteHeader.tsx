'use client';

import { useTranslations } from 'next-intl';
import { AuthNav } from '@/components/auth/AuthNav';
import { Logo } from '@/components/brand/Logo';
import { STRATIVU_URL } from '@/config/channels';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

const NAV = [
  { href: '/events', key: 'events' },
  { href: '/blog', key: 'blog' },
  { href: '/mentorship', key: 'mentorship' },
] as const;

/**
 * Slim bar as on raycast.com: logo, three links, quiet tools, one account control. Below lg
 * the three links move to a second row so nothing is hidden behind a menu.
 */
export function SiteHeader() {
  const t = useTranslations('header');
  const tCommon = useTranslations('common');
  const pathname = usePathname();

  const navLinks = NAV.map((item) => (
    <li key={item.href} className="shrink-0">
      <Link
        href={item.href}
        aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
        className="inline-flex min-h-10 items-center px-3 text-sm whitespace-nowrap text-fg-muted transition-colors hover:text-fg aria-[current=page]:text-fg"
      >
        {t(item.key)}
      </Link>
    </li>
  ));

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={cn(
          'header-pill mx-auto grid min-h-14 max-w-[72rem] grid-cols-[auto_1fr_auto] items-center gap-2 rounded-2xl border border-line/70 py-1.5 pr-2 pl-4 shadow-1 backdrop-blur-xl sm:pl-5',
          'bg-canvas/80 supports-[backdrop-filter]:bg-canvas/70',
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" aria-label={tCommon('logoHomeLabel')} className="shrink-0 rounded-md">
            <Logo height={30} priority compact />
          </Link>
          <a
            href={STRATIVU_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden min-h-8 items-center gap-1.5 rounded-full border border-line px-2.5 text-xs text-fg-subtle transition-colors hover:border-line-strong hover:text-fg sm:inline-flex"
          >
            <Logo variant="strativu" height={12} />
            {t('byStrativu')}
            <span className="sr-only">{tCommon('opensInNewTab')}</span>
          </a>
        </div>
        <nav aria-label={t('navLabel')} className="hidden justify-self-center lg:block">
          <ul className="flex items-center gap-2">{navLinks}</ul>
        </nav>
        <div className="col-start-3 flex items-center gap-1">
          <LanguageSwitcher />
          <ThemeToggle />
          <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-line sm:block" />
          <AuthNav />
        </div>
      </div>
      <nav
        aria-label={t('navLabel')}
        className="header-pill mx-auto mt-1.5 w-fit rounded-xl bg-canvas/80 px-2 backdrop-blur-xl lg:hidden"
      >
        <ul className="flex items-center justify-center gap-1">{navLinks}</ul>
      </nav>
    </header>
  );
}

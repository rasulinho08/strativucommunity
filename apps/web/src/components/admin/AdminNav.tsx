'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

const ITEMS = [
  { href: '/admin', key: 'overview', exact: true },
  { href: '/admin/live', key: 'live' },
  { href: '/admin/analytics', key: 'analytics' },
  { href: '/admin/members', key: 'members' },
  { href: '/admin/activity', key: 'activity' },
  { href: '/admin/sessions', key: 'sessions' },
  { href: '/admin/events', key: 'events' },
  { href: '/admin/event-types', key: 'eventTypes' },
  { href: '/admin/mentorship', key: 'mentorship' },
  { href: '/admin/mentors', key: 'mentors' },
  { href: '/admin/feedback', key: 'feedback' },
  { href: '/admin/newsletter', key: 'newsletter' },
  { href: '/admin/blog', key: 'blog' },
  { href: '/admin/audit', key: 'audit' },
  { href: '/admin/settings', key: 'settings' },
] as const;

/** Admin sections: a vertical list on desktop, a scrollable pill row on phones. */
export function AdminNav() {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')}>
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {ITEMS.map((item) => {
          const active = 'exact' in item ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg lg:rounded-control',
                  'aria-[current=page]:bg-primary-soft aria-[current=page]:font-semibold aria-[current=page]:text-accent',
                )}
              >
                {item.key === 'live' ? (
                  <span aria-hidden="true" className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" />
                    <span className="relative inline-flex size-2 rounded-full bg-success" />
                  </span>
                ) : null}
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

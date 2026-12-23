'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

const GROUPS = [
  {
    key: 'insights',
    items: [
      { href: '/admin', key: 'overview', exact: true },
      { href: '/admin/live', key: 'live' },
      { href: '/admin/analytics', key: 'analytics' },
      { href: '/admin/activity', key: 'activity' },
      { href: '/admin/audit', key: 'audit' },
    ],
  },
  {
    key: 'community',
    items: [
      { href: '/admin/members', key: 'members' },
      { href: '/admin/sessions', key: 'sessions' },
      { href: '/admin/mentors', key: 'mentors' },
      { href: '/admin/mentorship', key: 'mentorship' },
      { href: '/admin/feedback', key: 'feedback' },
    ],
  },
  {
    key: 'content',
    items: [
      { href: '/admin/spotlight', key: 'spotlight' },
      { href: '/admin/events', key: 'events' },
      { href: '/admin/event-types', key: 'eventTypes' },
      { href: '/admin/blog', key: 'blog' },
      { href: '/admin/newsletter', key: 'newsletter' },
    ],
  },
  { key: 'site', items: [{ href: '/admin/settings', key: 'settings' }] },
] as const;

/** Admin sections in four groups: a sidebar on desktop, one scrollable row on phones. */
export function AdminNav() {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')}>
      <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-6 lg:overflow-visible lg:px-0">
        {GROUPS.map((group) => (
          <div key={group.key} className="flex shrink-0 gap-1 lg:flex-col">
            <p className="hidden px-3 pb-1 font-mono text-[0.7rem] tracking-[0.16em] text-fg-subtle uppercase lg:block">
              {t(`groups.${group.key}`)}
            </p>
            <ul className="flex gap-1 lg:flex-col">
              {group.items.map((item) => {
                const active =
                  'exact' in item
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm whitespace-nowrap text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg',
                        'aria-[current=page]:bg-surface-2 aria-[current=page]:font-medium aria-[current=page]:text-fg aria-[current=page]:shadow-[inset_2px_0_0_var(--color-primary)]',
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
          </div>
        ))}
      </div>
    </nav>
  );
}

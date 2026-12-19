import type { AuthEventItem } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { flag } from '@/lib/admin';
import { cn } from '@/lib/cn';

const TONE: Record<AuthEventItem['type'], string> = {
  signup: 'bg-success-soft text-success',
  login_success: 'bg-primary-soft text-accent',
  login_failed: 'bg-danger-soft text-danger',
  logout: 'bg-surface-3 text-fg-muted',
  password_changed: 'bg-surface-3 text-fg',
  profile_updated: 'bg-surface-3 text-fg-muted',
  account_deleted: 'bg-danger-soft text-danger',
  session_revoked: 'bg-surface-3 text-fg',
};

/** Account events table (also used on the overview and member pages). */
export async function ActivityTable({
  events,
  compact = false,
}: {
  events: AuthEventItem[];
  compact?: boolean;
}) {
  const t = await getTranslations('admin.activity');
  const format = await getFormatter();

  if (events.length === 0) {
    return <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-panel border border-line bg-surface">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">{t('tableLabel')}</caption>
        <thead className="border-b border-line text-xs text-fg-subtle">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.time')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.event')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.who')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.device')}
            </th>
            {compact ? null : (
              <th scope="col" className="px-4 py-3 font-medium">
                {t('columns.ip')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-b border-line/60 last:border-0">
              <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">
                <time
                  dateTime={event.createdAt}
                  title={format.dateTime(new Date(event.createdAt), {
                    dateStyle: 'full',
                    timeStyle: 'medium',
                  })}
                >
                  {format.relativeTime(new Date(event.createdAt))}
                </time>
              </td>
              <td className="px-4 py-3">
                <span
                  className={cn(
                    'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                    TONE[event.type],
                  )}
                >
                  {t(`types.${event.type}`)}
                </span>
              </td>
              <td className="max-w-[16rem] px-4 py-3">
                {event.memberId ? (
                  <Link
                    href={`/admin/members/${event.memberId}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {event.memberName ?? event.email}
                  </Link>
                ) : (
                  <span className="text-fg-muted">{event.email ?? '—'}</span>
                )}
                {event.memberId && event.email ? (
                  <span className="block truncate text-xs text-fg-subtle">{event.email}</span>
                ) : null}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                {t(`devices.${event.device}`)}
                {event.browser || event.os ? (
                  <span className="block text-xs text-fg-subtle">
                    {[event.browser, event.os].filter(Boolean).join(' · ')}
                  </span>
                ) : null}
              </td>
              {compact ? null : (
                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-fg-muted">
                  {event.ipMasked ?? '—'}{' '}
                  {event.country ? (
                    <span title={event.country}>
                      {flag(event.country)} {event.country}
                    </span>
                  ) : null}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

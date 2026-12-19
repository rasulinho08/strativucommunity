import type { ActiveSessionItem } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { flag } from '@/lib/admin';
import { RevokeButton } from './RevokeButton';

export async function SessionsTable({
  sessions,
  showMember = true,
}: {
  sessions: ActiveSessionItem[];
  showMember?: boolean;
}) {
  const t = await getTranslations('admin.sessions');
  const tActivity = await getTranslations('admin.activity');
  const format = await getFormatter();

  if (sessions.length === 0) {
    return <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-panel border border-line bg-surface">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">{t('tableLabel')}</caption>
        <thead className="border-b border-line text-xs text-fg-subtle">
          <tr>
            {showMember ? (
              <th scope="col" className="px-4 py-3 font-medium">
                {t('columns.member')}
              </th>
            ) : null}
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.status')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.device')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.lastActive')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t('columns.signedIn')}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              <span className="sr-only">{t('columns.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session.id} className="border-b border-line/60 last:border-0">
              {showMember ? (
                <td className="max-w-[16rem] px-4 py-3">
                  <Link
                    href={`/admin/members/${session.memberId}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {session.memberName}
                  </Link>
                  <span className="block truncate text-xs text-fg-subtle">
                    {session.memberEmail}
                  </span>
                </td>
              ) : null}
              <td className="px-4 py-3 whitespace-nowrap">
                {session.online ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-semibold text-success">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                    {t('online')}
                  </span>
                ) : (
                  <span className="text-xs text-fg-subtle">{t('idle')}</span>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                {tActivity(`devices.${session.device}`)}
                <span className="block text-xs text-fg-subtle">
                  {[session.browser, session.os].filter(Boolean).join(' · ') || '—'}
                  {session.country ? ` · ${flag(session.country)} ${session.country}` : ''}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                <time dateTime={session.lastUsedAt}>
                  {format.relativeTime(new Date(session.lastUsedAt))}
                </time>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                <time dateTime={session.createdAt}>
                  {format.dateTime(new Date(session.createdAt), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </time>
                {session.ipMasked ? (
                  <span className="block font-mono text-xs text-fg-subtle">{session.ipMasked}</span>
                ) : null}
              </td>
              <td className="px-4 py-3 text-right">
                <RevokeButton sessionId={session.id} label={t('revoke')} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

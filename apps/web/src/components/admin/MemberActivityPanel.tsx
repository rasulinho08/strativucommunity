import type { MemberActivity } from '@strativu/shared';
import { getTranslations } from 'next-intl/server';
import { serverApi } from '@/lib/api/server';
import { ActivityTable } from './ActivityTable';
import { RevokeButton } from './RevokeButton';
import { SessionsTable } from './SessionsTable';

/** On a member's admin page: where they're signed in and their recent account events. */
export async function MemberActivityPanel({ memberId }: { memberId: string }) {
  const t = await getTranslations('admin.memberActivity');
  const data = await serverApi<MemberActivity>(`/admin/activity/members/${memberId}`);

  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="member-sessions" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="member-sessions" className="text-heading font-semibold">
            {t('sessionsTitle', { count: data.sessions.length })}
          </h2>
          {data.sessions.length > 0 ? (
            <RevokeButton memberId={memberId} label={t('revokeAll')} />
          ) : null}
        </div>
        {data.failedLoginsLast24h > 0 ? (
          <p
            role="status"
            className="rounded-control border border-danger/50 bg-danger-soft p-3 text-sm text-danger"
          >
            {t('failedWarning', { count: data.failedLoginsLast24h })}
          </p>
        ) : null}
        <SessionsTable sessions={data.sessions} showMember={false} />
      </section>
      <section aria-labelledby="member-events" className="flex flex-col gap-4">
        <h2 id="member-events" className="text-heading font-semibold">
          {t('eventsTitle')}
        </h2>
        <ActivityTable events={data.events} compact />
      </section>
    </div>
  );
}

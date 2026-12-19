'use client';

import type { LiveActivity } from '@strativu/shared';
import { useFormatter, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import { apiRequest } from '@/lib/api';
import { flag } from '@/lib/admin';

const REFRESH_MS = 15_000;

/** Who is on the site right now. Refreshes every 15 s while the tab is visible; can be paused. */
export function LivePanel({ initial }: { initial: LiveActivity }) {
  const t = useTranslations('admin.live');
  const tDevices = useTranslations('admin.activity.devices');
  const format = useFormatter();
  const [data, setData] = useState(initial);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setData(await apiRequest<LiveActivity>('/admin/analytics/live'));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    const tick = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const id = window.setInterval(tick, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [paused, refresh]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-fg-subtle" aria-live="polite">
          {failed
            ? t('refreshFailed')
            : t('updated', {
                time: format.dateTime(new Date(data.generatedAt), { timeStyle: 'medium' }),
              })}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => void refresh()}>
            {t('refresh')}
          </Button>
          <Button variant="secondary" aria-pressed={paused} onClick={() => setPaused(!paused)}>
            {paused ? t('resume') : t('pause')}
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-panel border border-line bg-surface p-5 shadow-1">
          <dt className="flex items-center gap-2 text-sm text-fg-muted">
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {t('visitors')}
          </dt>
          <dd className="text-[2.5rem] leading-tight font-semibold tabular-nums">
            {data.visitorsOnline}
          </dd>
        </div>
        <div className="rounded-panel border border-line bg-surface p-5 shadow-1">
          <dt className="flex items-center gap-2 text-sm text-fg-muted">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            {t('members')}
          </dt>
          <dd className="text-[2.5rem] leading-tight font-semibold tabular-nums">
            {data.membersOnline}
          </dd>
        </div>
      </dl>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section
          aria-labelledby="online-members"
          className="rounded-panel border border-line bg-surface p-5 shadow-1"
        >
          <h2 id="online-members" className="mb-3 font-semibold">
            {t('onlineMembers')}
          </h2>
          {data.onlineMembers.length === 0 ? (
            <p className="text-sm text-fg-subtle">{t('noMembers')}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line/60">
              {data.onlineMembers.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link
                    href={`/admin/members/${member.id}`}
                    className="truncate font-medium underline-offset-4 hover:underline"
                  >
                    {member.name}
                  </Link>
                  <span className="shrink-0 text-xs text-fg-subtle">
                    {tDevices(member.device as 'desktop')} ·{' '}
                    {format.relativeTime(new Date(member.lastUsedAt), new Date(data.generatedAt))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-labelledby="recent-views"
          className="rounded-panel border border-line bg-surface p-5 shadow-1"
        >
          <h2 id="recent-views" className="mb-3 font-semibold">
            {t('recentViews')}
          </h2>
          {data.recentViews.length === 0 ? (
            <p className="text-sm text-fg-subtle">{t('noViews')}</p>
          ) : (
            <ol className="flex flex-col divide-y divide-line/60">
              {data.recentViews.map((view, index) => (
                <li
                  key={`${view.createdAt}-${index}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-2.5"
                >
                  <span className="truncate font-mono text-[0.8125rem]">{view.path}</span>
                  <time dateTime={view.createdAt} className="text-xs text-fg-subtle tabular-nums">
                    {format.relativeTime(new Date(view.createdAt), new Date(data.generatedAt))}
                  </time>
                  <span className="col-span-2 text-xs text-fg-subtle">
                    {tDevices(view.device as 'desktop')}
                    {view.country ? ` · ${flag(view.country)} ${view.country}` : ''}
                    {view.referrerHost ? ` · ${t('from', { host: view.referrerHost })}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

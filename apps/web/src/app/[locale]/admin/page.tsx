import {
  JOURNEY_STAGES,
  MEMBER_SEGMENTS,
  type AdminStats,
  type AnalyticsOverview,
  type AuthEventList,
  type CommunityOverview,
  type NewsletterStats,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { ActivityTable } from '@/components/admin/ActivityTable';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { BarList } from '@/components/admin/BarList';
import { KpiTile } from '@/components/admin/KpiTile';
import { TopList } from '@/components/admin/TopList';
import { TrendChart } from '@/components/admin/TrendChart';
import { buttonClasses } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { trend } from '@/lib/admin';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

const QUICK = [
  {
    key: 'mentor',
    href: '/admin/mentors/new',
    tone: 'text-tone-rose bg-tone-rose/10 ring-tone-rose/25',
    path: 'M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM3.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M18 8v6M15 11h6',
  },
  {
    key: 'spotlight',
    href: '/admin/spotlight',
    tone: 'text-tone-violet bg-tone-violet/10 ring-tone-violet/25',
    path: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5',
  },
  {
    key: 'event',
    href: '/admin/events/new',
    tone: 'text-tone-blue bg-tone-blue/10 ring-tone-blue/25',
    path: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 13v4M10 15h4',
  },
  {
    key: 'blog',
    href: '/admin/blog',
    tone: 'text-tone-emerald bg-tone-emerald/10 ring-tone-emerald/25',
    path: 'M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h5',
  },
  {
    key: 'newsletter',
    href: '/admin/newsletter',
    tone: 'text-tone-amber bg-tone-amber/10 ring-tone-amber/25',
    path: 'M3 6h18v12H3zM3 7l9 6 9-6',
  },
] as const;

/** Running member total for the sparkline: ends at today's total, steps back by daily signups. */
function cumulative(daily: number[], total: number): number[] {
  const out: number[] = [];
  let running = total;
  for (let i = daily.length - 1; i >= 0; i--) {
    out.unshift(running);
    running -= daily[i] ?? 0;
  }
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireAdmin(locale, '/admin');

  const [stats, analytics, events, newsletter, community] = await Promise.all([
    serverApi<AdminStats>('/admin/stats'),
    serverApi<AnalyticsOverview>('/admin/analytics/overview?range=30d'),
    serverApi<AuthEventList>('/admin/activity/events?page=1'),
    serverApi<NewsletterStats>('/admin/newsletter/stats'),
    serverApi<CommunityOverview>('/admin/community/overview').catch(() => null),
  ]);

  const t = await getTranslations();
  const format = await getFormatter();
  const number = (value: number) => format.number(value);
  const share = (value: number) =>
    format.number(value, { style: 'percent', maximumFractionDigits: 0 });
  const change = (current: number, previous: number) => {
    const value = trend(current, previous);
    if (value === null) return { change: t('admin.kpi.new'), changeLabel: t('admin.kpi.newLabel') };
    return {
      change: `${value >= 0 ? '+' : ''}${format.number(value, { style: 'percent', maximumFractionDigits: 0 })}`,
      changeLabel: t('admin.kpi.changeLabel', {
        change: format.number(Math.abs(value), { style: 'percent', maximumFractionDigits: 0 }),
        direction: value >= 0 ? 'up' : 'down',
      }),
      tone: value > 0 ? ('good' as const) : value < 0 ? ('bad' as const) : ('neutral' as const),
    };
  };
  const day = (iso: string) =>
    format.dateTime(new Date(iso), { day: 'numeric', month: 'short', timeZone: 'UTC' });

  return (
    <div className="flex flex-col gap-8 pb-8">
      <AdminHeader
        title={t('admin.overview.title', { name: me.name.split(/\s+/)[0] ?? me.name })}
        lead={t('admin.overview.lead')}
        actions={
          <Link href="/admin/live" className={buttonClasses({ variant: 'secondary' })}>
            <span aria-hidden="true" className="size-2 rounded-full bg-success" />
            {t('admin.overview.onlineNow', {
              count: analytics.visitorsOnline + analytics.membersOnline,
            })}
          </Link>
        }
      />

      <nav
        aria-label={t('admin.overview.quickActions')}
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {QUICK.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
          >
            <span
              className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ${q.tone}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={q.path} />
              </svg>
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold">
                {t(`admin.overview.quick.${q.key}`)}
              </span>
              <span className="truncate text-xs text-fg-subtle">
                {t(`admin.overview.quick.${q.key}Hint`)}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="ml-auto text-fg-subtle transition-transform group-hover:translate-x-0.5"
            >
              →
            </span>
          </Link>
        ))}
      </nav>

      <section aria-labelledby="kpi-title">
        <h2 id="kpi-title" className="sr-only">
          {t('admin.overview.kpiTitle')}
        </h2>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <KpiTile
            size="lg"
            label={t('admin.kpi.members')}
            value={number(stats.totalMembers)}
            hint={t('admin.kpi.newIn30', { count: stats.newLast30Days })}
            spark={cumulative(
              analytics.series.map((p) => p.signups),
              stats.totalMembers,
            )}
            color="var(--color-primary)"
          />
          <KpiTile
            size="lg"
            label={t('admin.kpi.signups30')}
            value={number(analytics.totals.signups)}
            {...change(analytics.totals.signups, analytics.previous.signups)}
            spark={analytics.series.map((p) => p.signups)}
            color="var(--color-tone-violet)"
          />
          <KpiTile
            size="lg"
            label={t('admin.kpi.visitors30')}
            value={number(analytics.totals.visitors)}
            {...change(analytics.totals.visitors, analytics.previous.visitors)}
            spark={analytics.series.map((p) => p.visitors)}
            color="var(--color-success)"
          />
          <KpiTile
            size="lg"
            label={t('admin.kpi.views30')}
            value={number(analytics.totals.views)}
            {...change(analytics.totals.views, analytics.previous.views)}
            spark={analytics.series.map((p) => p.views)}
            color="var(--color-tone-amber)"
          />
        </dl>
        <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiTile
            label={t('admin.kpi.online')}
            value={number(analytics.membersOnline)}
            hint={t('admin.kpi.visitorsOnline', { count: analytics.visitorsOnline })}
            tone="live"
          />
          <KpiTile
            label={t('admin.kpi.activeMembers')}
            value={`${number(analytics.activeMembers.day)} / ${number(analytics.activeMembers.week)} / ${number(analytics.activeMembers.month)}`}
            hint={t('admin.kpi.dauWauMau')}
          />
          <KpiTile
            label={t('admin.kpi.subscribers')}
            value={number(newsletter.confirmed)}
            hint={t('admin.kpi.pending', { count: newsletter.pending })}
          />
          <KpiTile
            label={t('admin.kpi.failedLogins30')}
            value={number(analytics.totals.failedLogins)}
            hint={t('admin.kpi.logins30', { count: analytics.totals.logins })}
            tone={analytics.totals.failedLogins > analytics.totals.logins ? 'bad' : 'neutral'}
          />
        </dl>
      </section>

      {community ? (
        <section aria-labelledby="community-title" className="flex flex-col gap-3">
          <h2 id="community-title" className="text-heading font-semibold">
            {t('admin.community.title')}
          </h2>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            <KpiTile
              label={t('admin.community.upcomingEvents')}
              value={number(community.events.upcoming)}
              hint={t('admin.community.registrations30', {
                count: community.events.registrations30d,
              })}
            />
            <KpiTile
              label={t('admin.community.attendance')}
              value={
                community.events.attendanceRate === null
                  ? '—'
                  : share(community.events.attendanceRate)
              }
              hint={t('admin.community.attendanceHint')}
            />
            <KpiTile
              label={t('admin.community.mentors')}
              value={number(community.mentorship.mentors)}
              hint={t('admin.community.pendingApplications', {
                count: community.mentorship.pendingApplications,
              })}
              tone={community.mentorship.pendingApplications > 0 ? 'bad' : 'neutral'}
            />
            <KpiTile
              label={t('admin.community.mentorship30')}
              value={`${number(community.mentorship.requests30d)} / ${number(community.mentorship.completed30d)}`}
              hint={t('admin.community.mentorshipHint')}
            />
            <KpiTile
              label={t('admin.community.rating')}
              value={
                community.feedback.averageRating === null
                  ? '—'
                  : `${community.feedback.averageRating} / 5`
              }
              hint={t('admin.community.feedback30', { count: community.feedback.count30d })}
            />
            <KpiTile
              label="NPS"
              value={community.feedback.nps === null ? '—' : number(community.feedback.nps)}
              hint={t('admin.community.npsHint')}
            />
            <KpiTile
              label={t('admin.community.points30')}
              value={number(community.points.awarded30d)}
              hint={t('admin.community.earners', { count: community.points.activeEarners30d })}
            />
            <KpiTile
              label={t('admin.community.pendingPosts')}
              value={number(community.blog.pendingReview)}
              hint={t('admin.community.pendingPostsHint')}
              tone={community.blog.pendingReview > 0 ? 'bad' : 'neutral'}
            />
          </dl>
          {community.topTrackEvents.length ? (
            <TopList
              title={t('admin.community.topEvents')}
              rows={community.topTrackEvents}
              emptyText={t('admin.analytics.noData')}
              formatValue={number}
              formatShare={share}
            />
          ) : null}
        </section>
      ) : null}

      <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <TrendChart
          title={t('admin.analytics.trafficTitle', { range: t('admin.analytics.ranges.30d') })}
          points={analytics.series}
          series={[
            { key: 'views', label: t('admin.analytics.views'), color: 'var(--color-primary)' },
            {
              key: 'visitors',
              label: t('admin.analytics.visitors'),
              color: 'var(--color-success)',
            },
            { key: 'signups', label: t('admin.analytics.signups'), color: 'var(--color-danger)' },
          ]}
          formatBucket={day}
          formatValue={number}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <TopList
          title={t('admin.analytics.topPages')}
          rows={analytics.topPages.slice(0, 6)}
          emptyText={t('admin.analytics.noData')}
          formatValue={number}
          formatShare={share}
        />
        <TopList
          title={t('admin.analytics.referrers')}
          rows={analytics.referrers.slice(0, 6)}
          emptyText={t('admin.analytics.noReferrers')}
          formatValue={number}
          formatShare={share}
        />
        <TopList
          title={t('admin.analytics.devices')}
          rows={analytics.devices}
          label={(key) => t(`admin.activity.devices.${key as 'desktop'}`)}
          emptyText={t('admin.analytics.noData')}
          formatValue={number}
          formatShare={share}
        />
      </div>

      <div className="grid items-start gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:grid-cols-2 lg:gap-10">
        <BarList
          title={t('admin.stats.bySegment')}
          rows={MEMBER_SEGMENTS.map((segment) => ({
            label: t(`options.segments.${segment}`),
            value: stats.bySegment[segment],
          })).sort((a, b) => b.value - a.value)}
          formatValue={number}
          formatShare={share}
        />
        <BarList
          title={t('admin.stats.byStage')}
          rows={JOURNEY_STAGES.map((stage) => ({
            label: t(`options.journeyStages.${stage}`),
            value: stats.byJourneyStage[stage],
          }))}
          formatValue={number}
          formatShare={share}
        />
      </div>

      <section aria-labelledby="recent-activity" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-activity" className="text-heading font-semibold">
            {t('admin.overview.recentActivity')}
          </h2>
          <Link
            href="/admin/activity"
            className="text-sm text-accent underline-offset-4 hover:underline"
          >
            {t('admin.overview.seeAll')}
          </Link>
        </div>
        <ActivityTable events={events.items.slice(0, 8)} compact />
      </section>
    </div>
  );
}

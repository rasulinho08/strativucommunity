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

      <section aria-labelledby="kpi-title">
        <h2 id="kpi-title" className="sr-only">
          {t('admin.overview.kpiTitle')}
        </h2>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          <KpiTile
            label={t('admin.kpi.members')}
            value={number(stats.totalMembers)}
            hint={t('admin.kpi.newIn30', { count: stats.newLast30Days })}
          />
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
            label={t('admin.kpi.signups30')}
            value={number(analytics.totals.signups)}
            {...change(analytics.totals.signups, analytics.previous.signups)}
          />
          <KpiTile
            label={t('admin.kpi.views30')}
            value={number(analytics.totals.views)}
            {...change(analytics.totals.views, analytics.previous.views)}
          />
          <KpiTile
            label={t('admin.kpi.visitors30')}
            value={number(analytics.totals.visitors)}
            {...change(analytics.totals.visitors, analytics.previous.visitors)}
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

      <section className="rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6">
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

      <div className="grid items-start gap-4 rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6 lg:grid-cols-2 lg:gap-10">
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

import {
  ANALYTICS_RANGES,
  analyticsQuerySchema,
  type AnalyticsOverview,
  type AnalyticsRange,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { KpiTile } from '@/components/admin/KpiTile';
import { TopList } from '@/components/admin/TopList';
import { TrendChart } from '@/components/admin/TrendChart';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { firstParam, flag, trend, type SearchParams } from '@/lib/admin';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

export default async function AdminAnalyticsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const parsed = analyticsQuerySchema.safeParse({ range: firstParam((await searchParams).range) });
  const range: AnalyticsRange = parsed.success ? parsed.data.range : '30d';
  await requireAdmin(locale, `/admin/analytics?range=${range}`);
  const data = await serverApi<AnalyticsOverview>(`/admin/analytics/overview?range=${range}`);

  const t = await getTranslations();
  const format = await getFormatter();
  const number = (value: number) => format.number(value);
  const share = (value: number) =>
    format.number(value, { style: 'percent', maximumFractionDigits: 0 });
  const bucket = (iso: string) =>
    range === '24h'
      ? format.dateTime(new Date(iso), { hour: '2-digit', minute: '2-digit' })
      : format.dateTime(new Date(iso), { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const change = (current: number, previous: number) => {
    const value = trend(current, previous);
    if (value === null) return { change: t('admin.kpi.new') };
    return {
      change: `${value >= 0 ? '+' : ''}${format.number(value, { style: 'percent', maximumFractionDigits: 0 })}`,
      changeLabel: t('admin.kpi.changeLabel', {
        change: format.number(Math.abs(value), { style: 'percent', maximumFractionDigits: 0 }),
        direction: value >= 0 ? 'up' : 'down',
      }),
      tone: value > 0 ? ('good' as const) : value < 0 ? ('bad' as const) : ('neutral' as const),
    };
  };
  const top = (
    key: keyof Pick<
      AnalyticsOverview,
      'topPages' | 'referrers' | 'utmSources' | 'utmCampaigns' | 'browsers' | 'os' | 'languages'
    >,
    title: string,
    empty = t('admin.analytics.noData'),
  ) => (
    <TopList
      title={title}
      rows={data[key]}
      emptyText={empty}
      formatValue={number}
      formatShare={share}
    />
  );
  const pagesPerVisitor = data.totals.visitors ? data.totals.views / data.totals.visitors : 0;

  return (
    <div className="flex flex-col gap-8 pb-8">
      <AdminHeader title={t('admin.analytics.title')} lead={t('admin.analytics.lead')} />

      <nav aria-label={t('admin.analytics.rangeLabel')}>
        <ul className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-surface p-1">
          {ANALYTICS_RANGES.map((option) => (
            <li key={option}>
              <Link
                href={`/admin/analytics?range=${option}`}
                aria-current={option === range ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-9 items-center rounded-full px-4 text-sm text-fg-muted hover:text-fg',
                  'aria-[current=page]:bg-primary aria-[current=page]:text-on-primary',
                )}
              >
                {t(`admin.analytics.ranges.${option}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiTile
          label={t('admin.analytics.views')}
          value={number(data.totals.views)}
          {...change(data.totals.views, data.previous.views)}
        />
        <KpiTile
          label={t('admin.analytics.visitors')}
          value={number(data.totals.visitors)}
          {...change(data.totals.visitors, data.previous.visitors)}
        />
        <KpiTile
          label={t('admin.analytics.pagesPerVisitor')}
          value={format.number(pagesPerVisitor, { maximumFractionDigits: 1 })}
        />
        <KpiTile
          label={t('admin.analytics.signups')}
          value={number(data.totals.signups)}
          {...change(data.totals.signups, data.previous.signups)}
        />
        <KpiTile
          label={t('admin.analytics.conversion')}
          value={
            data.totals.visitors
              ? format.number(data.totals.signups / data.totals.visitors, {
                  style: 'percent',
                  maximumFractionDigits: 1,
                })
              : '—'
          }
          hint={t('admin.analytics.conversionHint')}
        />
        <KpiTile
          label={t('admin.kpi.online')}
          value={number(data.visitorsOnline)}
          hint={t('admin.analytics.visitorsNow')}
          tone="live"
        />
      </dl>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6">
        <TrendChart
          title={t('admin.analytics.trafficTitle', { range: t(`admin.analytics.ranges.${range}`) })}
          points={data.series}
          series={[
            { key: 'views', label: t('admin.analytics.views'), color: 'var(--color-primary)' },
            {
              key: 'visitors',
              label: t('admin.analytics.visitors'),
              color: 'var(--color-success)',
            },
          ]}
          formatBucket={bucket}
          formatValue={number}
        />
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-1 sm:p-6">
        <TrendChart
          title={t('admin.analytics.signupsTitle')}
          points={data.series}
          series={[
            { key: 'signups', label: t('admin.analytics.signups'), color: 'var(--color-danger)' },
          ]}
          formatBucket={bucket}
          formatValue={number}
        />
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {top('topPages', t('admin.analytics.topPages'))}
        {top('referrers', t('admin.analytics.referrers'), t('admin.analytics.noReferrers'))}
        {top('utmSources', t('admin.analytics.utmSources'), t('admin.analytics.noUtm'))}
        {top('utmCampaigns', t('admin.analytics.utmCampaigns'), t('admin.analytics.noUtm'))}
        <TopList
          title={t('admin.analytics.devices')}
          rows={data.devices}
          label={(key) => t(`admin.activity.devices.${key as 'desktop'}`)}
          emptyText={t('admin.analytics.noData')}
          formatValue={number}
          formatShare={share}
        />
        {top('browsers', t('admin.analytics.browsers'))}
        {top('os', t('admin.analytics.os'))}
        <TopList
          title={t('admin.analytics.countries')}
          rows={data.countries}
          label={(key) => `${flag(key)} ${key}`}
          emptyText={t('admin.analytics.noCountries')}
          formatValue={number}
          formatShare={share}
        />
        {top('languages', t('admin.analytics.languages'))}
      </div>

      <p className="text-sm text-fg-subtle">{t('admin.analytics.privacyNote')}</p>
    </div>
  );
}

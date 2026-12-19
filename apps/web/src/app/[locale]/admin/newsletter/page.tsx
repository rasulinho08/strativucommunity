import {
  SUBSCRIBER_STATUSES,
  adminSubscribersQuerySchema,
  type MailStatus,
  type NewsletterCampaignList,
  type NewsletterStats,
  type NewsletterSubscriberList,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { DeleteSubscriberButton } from '@/components/admin/DeleteSubscriberButton';
import { KpiTile } from '@/components/admin/KpiTile';
import { Pagination } from '@/components/admin/Pagination';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { firstParam, toQueryString, type SearchParams } from '@/lib/admin';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';
import { API_PATH } from '@/lib/env';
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

const STATUS_TONE = {
  confirmed: 'bg-success-soft text-success',
  pending: 'bg-surface-3 text-fg-muted',
  unsubscribed: 'bg-danger-soft text-danger',
  draft: 'bg-surface-3 text-fg-muted',
  sending: 'bg-primary-soft text-accent',
  sent: 'bg-success-soft text-success',
  failed: 'bg-danger-soft text-danger',
} as const;

export default async function AdminNewsletterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminSubscribersQuerySchema.safeParse({
    q: firstParam(raw.q),
    status: firstParam(raw.status),
    page: firstParam(raw.page),
  });
  const filters = parsed.success ? parsed.data : { page: 1 };
  const filterQuery = toQueryString({ q: filters.q, status: filters.status });
  const query = (page?: number) =>
    toQueryString({
      q: filters.q,
      status: filters.status,
      page: page && page > 1 ? page : undefined,
    });
  await requireAdmin(locale, `/admin/newsletter${query(filters.page)}`);

  const [stats, status, campaigns, subscribers] = await Promise.all([
    serverApi<NewsletterStats>('/admin/newsletter/stats'),
    serverApi<MailStatus>('/admin/newsletter/status'),
    serverApi<NewsletterCampaignList>('/admin/newsletter/campaigns?page=1'),
    serverApi<NewsletterSubscriberList>(
      `/admin/newsletter/subscribers${toQueryString({ ...filters })}`,
    ),
  ]);
  const t = await getTranslations('admin.newsletter');
  const format = await getFormatter();
  const number = (value: number) => format.number(value);
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium' });

  return (
    <div className="flex flex-col gap-8 pb-8">
      <AdminHeader
        title={t('title')}
        lead={t('lead')}
        actions={<ButtonLink href="/admin/newsletter/campaigns/new">{t('newCampaign')}</ButtonLink>}
      />

      <p
        role="status"
        className={cn(
          'rounded-control border p-4 text-sm',
          status.configured
            ? 'border-success/40 bg-success-soft text-success'
            : 'border-danger/50 bg-danger-soft text-danger',
        )}
      >
        {status.configured ? t('mailOk', { from: status.from ?? '' }) : t('mailMissing')}
      </p>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile label={t('stats.confirmed')} value={number(stats.confirmed)} />
        <KpiTile label={t('stats.new30')} value={number(stats.newLast30Days)} />
        <KpiTile
          label={t('stats.pending')}
          value={number(stats.pending)}
          hint={t('stats.pendingHint')}
        />
        <KpiTile label={t('stats.unsubscribed')} value={number(stats.unsubscribed)} />
      </dl>

      <section aria-labelledby="campaigns-title" className="flex flex-col gap-4">
        <h2 id="campaigns-title" className="text-heading font-semibold">
          {t('campaigns')}
        </h2>
        {campaigns.items.length === 0 ? (
          <p className="rounded-panel border border-line p-6 text-fg-muted">{t('noCampaigns')}</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line/60 rounded-panel border border-line bg-surface">
            {campaigns.items.map((campaign) => (
              <li
                key={campaign.id}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={`/admin/newsletter/campaigns/${campaign.id}`}
                    className="font-semibold break-words underline-offset-4 hover:underline"
                  >
                    {campaign.subject}
                  </Link>
                  <p className="text-xs text-fg-subtle">
                    {campaign.sentAt
                      ? t('sentOn', { date: date(campaign.sentAt) })
                      : t('createdOn', { date: date(campaign.createdAt) })}
                    {campaign.status !== 'draft'
                      ? ` · ${t('sentCount', { sent: campaign.sent, total: campaign.recipients })}`
                      : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {campaign.language ? <Badge>{campaign.language.toUpperCase()}</Badge> : null}
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      STATUS_TONE[campaign.status],
                    )}
                  >
                    {t(`campaignStatus.${campaign.status}`)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="subscribers-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="subscribers-title" className="text-heading font-semibold">
            {t('subscribers')}{' '}
            <span className="text-base font-normal text-fg-muted">
              {t('count', { count: subscribers.total })}
            </span>
          </h2>
          <a
            href={`${API_PATH}/admin/newsletter/subscribers/export.csv${filterQuery}`}
            download
            className={buttonClasses({ variant: 'secondary' })}
          >
            <Icon name="download" />
            {t('export')}
          </a>
        </div>
        <form
          role="search"
          aria-label={t('filtersLabel')}
          className="grid gap-4 rounded-panel border border-line bg-surface p-4 shadow-1 sm:p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-end"
        >
          <TextField
            label={t('search')}
            name="q"
            type="search"
            defaultValue={filters.q ?? ''}
            maxLength={100}
          />
          <SelectField
            label={t('status')}
            name="status"
            defaultValue={filters.status ?? ''}
            options={[
              { value: '', label: t('allStatuses') },
              ...SUBSCRIBER_STATUSES.map((value) => ({
                value,
                label: t(`subscriberStatus.${value}`),
              })),
            ]}
          />
          <div className="flex items-center gap-2">
            <button type="submit" className={buttonClasses()}>
              <Icon name="search" />
              {t('apply')}
            </button>
            {filterQuery ? (
              <Link
                href="/admin/newsletter"
                className={buttonClasses({ variant: 'quiet', className: 'px-2' })}
              >
                {t('clear')}
              </Link>
            ) : null}
          </div>
        </form>
        {subscribers.items.length === 0 ? (
          <p className="rounded-panel border border-line p-6 text-fg-muted">{t('noSubscribers')}</p>
        ) : (
          <div className="overflow-x-auto rounded-panel border border-line bg-surface">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">{t('subscribers')}</caption>
              <thead className="border-b border-line text-xs text-fg-subtle">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('columns.email')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('columns.status')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('columns.language')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('columns.source')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('columns.date')}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{t('columns.actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {subscribers.items.map((subscriber) => (
                  <tr key={subscriber.id} className="border-b border-line/60 last:border-0">
                    <td className="max-w-[18rem] px-4 py-3 break-all">
                      {subscriber.email}
                      {subscriber.isMember ? <Badge className="ml-2">{t('member')}</Badge> : null}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                          STATUS_TONE[subscriber.status],
                        )}
                      >
                        {t(`subscriberStatus.${subscriber.status}`)}
                      </span>
                    </td>
                    <td className="px-4 py-3 uppercase text-fg-muted">{subscriber.language}</td>
                    <td className="px-4 py-3 text-fg-muted">{subscriber.source ?? '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                      {date(subscriber.confirmedAt ?? subscriber.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DeleteSubscriberButton id={subscriber.id} email={subscriber.email} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={subscribers.page}
          totalPages={subscribers.totalPages}
          href={(page) => `/admin/newsletter${query(page)}`}
        />
      </section>
    </div>
  );
}

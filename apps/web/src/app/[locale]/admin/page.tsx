import {
  adminMembersQuerySchema,
  JOURNEY_STAGES,
  MEMBER_SEGMENTS,
  type AdminMember,
  type AdminStats,
  type Paginated,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { BarList } from '@/components/admin/BarList';
import { StatTile } from '@/components/admin/StatTile';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';
import { API_PATH } from '@/lib/env';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

type SearchParams = Record<string, string | string[] | undefined>;

function toQueryString(params: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `?${text}` : '';
}

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminMembersQuerySchema.safeParse({
    q: typeof raw.q === 'string' && raw.q.trim() ? raw.q : undefined,
    segment: typeof raw.segment === 'string' && raw.segment ? raw.segment : undefined,
    page: typeof raw.page === 'string' ? raw.page : undefined,
  });
  const filters = parsed.success ? parsed.data : { page: 1 };
  const filterQuery = toQueryString({ q: filters.q, segment: filters.segment });

  const me = await requireAdmin(
    locale,
    `/admin${toQueryString({ ...filters, page: filters.page > 1 ? filters.page : undefined })}`,
  );
  const [stats, members] = await Promise.all([
    serverApi<AdminStats>('/admin/stats'),
    serverApi<Paginated<AdminMember>>(`/admin/members${toQueryString(filters)}`),
  ]);

  const t = await getTranslations();
  const format = await getFormatter();
  const number = (value: number) => format.number(value);
  const share = (value: number) =>
    format.number(value, { style: 'percent', maximumFractionDigits: 0 });

  const segmentRows = MEMBER_SEGMENTS.map((segment) => ({
    label: t(`options.segments.${segment}`),
    value: stats.bySegment[segment],
  })).sort((a, b) => b.value - a.value);
  const stageRows = JOURNEY_STAGES.map((stage) => ({
    label: t(`options.journeyStages.${stage}`),
    value: stats.byJourneyStage[stage],
  }));

  const pageHref = (page: number) =>
    `/admin${toQueryString({ q: filters.q, segment: filters.segment, page: page > 1 ? page : undefined })}`;

  const exportHref = `${API_PATH}/admin/members/export.csv${filterQuery}`;
  const roleCell = (role: AdminMember['role']) =>
    role === 'admin' ? (
      <Badge tone="accent">{t('options.roles.admin')}</Badge>
    ) : (
      <span className="text-fg-muted">{t('options.roles.member')}</span>
    );

  return (
    <Container className="flex flex-col gap-10 pt-8 pb-8 md:pt-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-title">{t('admin.title')}</h1>
          <p className="text-lead text-fg-muted">{t('admin.lead')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/blog" className={buttonClasses({ variant: 'secondary' })}>
            {t('admin.blog.manage')}
          </Link>
          {/* Plain link: the browser downloads it with the session cookie via the /api proxy. */}
          <a href={exportHref} download className={buttonClasses({ variant: 'secondary' })}>
            <Icon name="download" />
            {t('admin.members.export')}
          </a>
        </div>
      </div>

      {/* Overview */}
      <section aria-labelledby="stats-title" className="flex flex-col gap-5">
        <h2 id="stats-title" className="sr-only">
          {t('admin.stats.label')}
        </h2>
        <dl className="grid grid-cols-3 gap-2 sm:gap-4">
          <StatTile
            icon="users"
            label={t('admin.stats.total')}
            value={number(stats.totalMembers)}
          />
          <StatTile
            icon="trend"
            label={t('admin.stats.last7')}
            value={number(stats.newLast7Days)}
          />
          <StatTile
            icon="calendar"
            label={t('admin.stats.last30')}
            value={number(stats.newLast30Days)}
          />
        </dl>
        <div className="grid items-start gap-8 rounded-panel border border-line bg-surface/50 p-5 sm:p-8 lg:grid-cols-2 lg:gap-12">
          <BarList
            title={t('admin.stats.bySegment')}
            rows={segmentRows}
            formatValue={number}
            formatShare={share}
          />
          <BarList
            title={t('admin.stats.byStage')}
            rows={stageRows}
            formatValue={number}
            formatShare={share}
          />
        </div>
      </section>

      {/* Members */}
      <section aria-labelledby="members-title" className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="members-title" className="font-display text-heading">
            {t('admin.members.title')}
          </h2>
          <p className="text-sm text-fg-muted" aria-live="polite">
            {t('admin.members.count', { count: members.total })}
          </p>
        </div>

        {/* GET form: filters live in the URL, so results are shareable and survive reloads. */}
        <form
          role="search"
          aria-label={t('admin.members.filtersLabel')}
          className="grid gap-4 rounded-panel border border-line bg-surface/50 p-4 sm:p-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-end"
        >
          <TextField
            label={t('admin.members.search')}
            name="q"
            type="search"
            defaultValue={filters.q ?? ''}
            maxLength={100}
          />
          <SelectField
            label={t('admin.members.segment')}
            name="segment"
            defaultValue={filters.segment ?? ''}
            options={[
              { value: '', label: t('admin.members.allSegments') },
              ...MEMBER_SEGMENTS.map((segment) => ({
                value: segment,
                label: t(`options.segments.${segment}`),
              })),
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              className={buttonClasses({ size: 'lg', className: 'grow md:grow-0' })}
            >
              <Icon name="search" />
              {t('admin.members.apply')}
            </button>
            {filterQuery ? (
              <Link
                href="/admin"
                className={buttonClasses({ variant: 'quiet', className: 'px-2' })}
              >
                {t('admin.members.clear')}
              </Link>
            ) : null}
          </div>
        </form>

        {members.items.length === 0 ? (
          <p className="rounded-panel border border-dashed border-line p-8 text-center text-fg-muted">
            {t('admin.members.empty')}
          </p>
        ) : (
          <>
            {/* Phones and small tablets: one card per member (no sideways scrolling). */}
            <ul
              className="flex flex-col gap-3 md:hidden"
              aria-label={t('admin.members.tableLabel')}
            >
              {members.items.map((member) => (
                <li key={member.id} className="rounded-panel border border-line bg-surface/60 p-4">
                  <div className="flex items-start gap-3">
                    <Avatar name={member.name} size="sm" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <Link
                        href={`/admin/members/${member.id}`}
                        className="self-start font-semibold text-accent underline decoration-1 underline-offset-4 hover:decoration-2"
                      >
                        {member.name}
                      </Link>
                      <span className="text-sm break-all text-fg-muted">{member.email}</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Badge>{t(`options.segments.${member.segment}`)}</Badge>
                        <Badge>{t(`options.journeyStages.${member.journeyStage}`)}</Badge>
                        {member.role === 'admin' ? (
                          <Badge tone="accent">{t('options.roles.admin')}</Badge>
                        ) : null}
                      </div>
                      <span className="mt-1 text-xs text-fg-muted tabular-nums">
                        {t('admin.member.joined')}:{' '}
                        {format.dateTime(new Date(member.createdAt), { dateStyle: 'medium' })}
                        {member.id === me.id ? ` ${t('admin.members.you')}` : ''}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* md+: table. */}
            <div className="hidden overflow-x-auto rounded-panel border border-line md:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">{t('admin.members.tableLabel')}</caption>
                <thead className="bg-surface/80 text-fg-muted">
                  <tr>
                    {(['name', 'email', 'segment', 'stage', 'role', 'joined'] as const).map(
                      (column) => (
                        <th
                          key={column}
                          scope="col"
                          className="px-4 py-3 font-semibold whitespace-nowrap"
                        >
                          {t(`admin.members.columns.${column}`)}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {members.items.map((member) => (
                    <tr key={member.id} className="transition-colors hover:bg-surface/50">
                      <th scope="row" className="px-4 py-3 font-semibold">
                        <span className="flex items-center gap-3">
                          <Avatar name={member.name} size="sm" />
                          <span>
                            <Link
                              href={`/admin/members/${member.id}`}
                              className="text-accent underline decoration-1 underline-offset-4 hover:decoration-2"
                            >
                              {member.name}
                            </Link>
                            {member.id === me.id ? (
                              <span className="ml-1 font-normal text-fg-muted">
                                {t('admin.members.you')}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </th>
                      <td className="px-4 py-3 break-all text-fg-muted">{member.email}</td>
                      <td className="px-4 py-3">{t(`options.segments.${member.segment}`)}</td>
                      <td className="px-4 py-3">
                        {t(`options.journeyStages.${member.journeyStage}`)}
                      </td>
                      <td className="px-4 py-3">{roleCell(member.role)}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-fg-muted tabular-nums">
                        {format.dateTime(new Date(member.createdAt), { dateStyle: 'medium' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {members.totalPages > 1 ? (
          <nav
            aria-label={t('admin.members.pagination')}
            className="flex items-center justify-between gap-4"
          >
            {members.page > 1 ? (
              <Link
                href={pageHref(members.page - 1)}
                className={buttonClasses({ variant: 'secondary' })}
              >
                {t('admin.members.previous')}
              </Link>
            ) : (
              <span />
            )}
            <p className="text-sm text-fg-muted">
              {t('admin.members.page', { page: members.page, total: members.totalPages })}
            </p>
            {members.page < members.totalPages ? (
              <Link
                href={pageHref(members.page + 1)}
                className={buttonClasses({ variant: 'secondary' })}
              >
                {t('admin.members.next')}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </section>
    </Container>
  );
}

import { AUTH_EVENT_TYPES, adminEventsQuerySchema, type AuthEventList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ActivityTable } from '@/components/admin/ActivityTable';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Pagination } from '@/components/admin/Pagination';
import { buttonClasses } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { firstParam, toQueryString, type SearchParams } from '@/lib/admin';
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

export default async function AdminActivityPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminEventsQuerySchema.safeParse({
    type: firstParam(raw.type),
    q: firstParam(raw.q),
    page: firstParam(raw.page),
  });
  const filters = parsed.success ? parsed.data : { page: 1 };
  const query = (page?: number) =>
    toQueryString({ type: filters.type, q: filters.q, page: page && page > 1 ? page : undefined });
  await requireAdmin(locale, `/admin/activity${query(filters.page)}`);
  const list = await serverApi<AuthEventList>(
    `/admin/activity/events${toQueryString({ ...filters })}`,
  );
  const t = await getTranslations('admin.activity');

  return (
    <div className="flex flex-col gap-6 pb-8">
      <AdminHeader title={t('title')} lead={t('lead')} />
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
          label={t('type')}
          name="type"
          defaultValue={filters.type ?? ''}
          options={[
            { value: '', label: t('allTypes') },
            ...AUTH_EVENT_TYPES.map((value) => ({ value, label: t(`types.${value}`) })),
          ]}
        />
        <div className="flex items-center gap-2">
          <button type="submit" className={buttonClasses()}>
            <Icon name="search" />
            {t('apply')}
          </button>
          {filters.type || filters.q ? (
            <Link
              href="/admin/activity"
              className={buttonClasses({ variant: 'quiet', className: 'px-2' })}
            >
              {t('clear')}
            </Link>
          ) : null}
        </div>
      </form>
      <p className="text-sm text-fg-muted" aria-live="polite">
        {t('count', { count: list.total })}
      </p>
      <ActivityTable events={list.items} />
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(page) => `/admin/activity${query(page)}`}
      />
    </div>
  );
}

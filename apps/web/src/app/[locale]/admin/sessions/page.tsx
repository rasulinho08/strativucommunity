import { adminSessionsQuerySchema, type ActiveSessionList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Pagination } from '@/components/admin/Pagination';
import { SessionsTable } from '@/components/admin/SessionsTable';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { firstParam, toQueryString, type SearchParams } from '@/lib/admin';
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

export default async function AdminSessionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminSessionsQuerySchema.safeParse({
    onlineOnly: firstParam(raw.online),
    page: firstParam(raw.page),
  });
  const filters = parsed.success ? parsed.data : { page: 1, onlineOnly: undefined };
  const query = (page?: number, online = filters.onlineOnly) =>
    toQueryString({
      online: online ? 'true' : undefined,
      page: page && page > 1 ? page : undefined,
    });
  await requireAdmin(locale, `/admin/sessions${query(filters.page)}`);
  const list = await serverApi<ActiveSessionList>(
    `/admin/activity/sessions${toQueryString({ onlineOnly: filters.onlineOnly ? 'true' : undefined, page: filters.page })}`,
  );
  const t = await getTranslations('admin.sessions');
  const tab =
    'inline-flex min-h-9 items-center rounded-full px-4 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-primary aria-[current=page]:text-on-primary';

  return (
    <div className="flex flex-col gap-6 pb-8">
      <AdminHeader title={t('title')} lead={t('lead')} />
      <nav aria-label={t('filterLabel')}>
        <ul className="inline-flex gap-1 rounded-full border border-line bg-surface p-1">
          <li>
            <Link
              href="/admin/sessions"
              aria-current={!filters.onlineOnly ? 'page' : undefined}
              className={cn(tab)}
            >
              {t('all')}
            </Link>
          </li>
          <li>
            <Link
              href={`/admin/sessions${query(1, true)}`}
              aria-current={filters.onlineOnly ? 'page' : undefined}
              className={cn(tab)}
            >
              {t('onlineOnly')}
            </Link>
          </li>
        </ul>
      </nav>
      <p className="text-sm text-fg-muted" aria-live="polite">
        {t('count', { count: list.total })}
      </p>
      <SessionsTable sessions={list.items} />
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(page) => `/admin/sessions${query(page)}`}
      />
    </div>
  );
}

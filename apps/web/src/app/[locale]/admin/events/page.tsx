import type { AdminEvent, Paginated } from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Pagination } from '@/components/admin/Pagination';
import { ButtonLink } from '@/components/ui/Button';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { firstParam, type SearchParams } from '@/lib/admin';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.events' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

const STATUS_TONE = {
  draft: 'bg-surface-3 text-fg-muted',
  published: 'bg-success-soft text-success',
  cancelled: 'bg-danger-soft text-danger',
};

export default async function AdminEventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const page = Number(firstParam((await searchParams).page)) || 1;
  await requireAdmin(locale, '/admin/events');
  const [list, t, format] = await Promise.all([
    serverApi<Paginated<AdminEvent>>(`/admin/events?page=${page}`),
    getTranslations('admin.events'),
    getFormatter(),
  ]);

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-title">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/mentors/new" variant="secondary">
            {t('newMentorship')}
          </ButtonLink>
          <ButtonLink href="/admin/events/new">{t('new')}</ButtonLink>
        </div>
      </div>
      {list.items.length === 0 ? (
        <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-panel border border-line">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="bg-surface-2 text-left text-fg-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('col.event')}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('col.date')}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  {t('col.registered')}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  {t('col.attended')}
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  {t('col.rating')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.items.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/events/${e.id}`}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {e.title}
                    </Link>
                    <span
                      className={cn(
                        'ml-2 rounded-full px-2 py-0.5 text-xs font-semibold',
                        STATUS_TONE[e.status],
                      )}
                    >
                      {t(`form.statuses.${e.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-fg-muted">
                    {format.dateTime(new Date(e.startsAt), {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Asia/Baku',
                    })}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {e.registered}
                    {e.capacity ? ` / ${e.capacity}` : ''}
                    {e.waitlisted ? <span className="text-fg-subtle"> +{e.waitlisted}</span> : null}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{e.attended}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{e.rating ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(n) => (n > 1 ? `/admin/events?page=${n}` : '/admin/events')}
      />
    </div>
  );
}

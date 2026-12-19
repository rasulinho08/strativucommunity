import { AUDIT_ACTIONS, adminAuditQuerySchema, type AuditLogList } from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Pagination } from '@/components/admin/Pagination';
import { buttonClasses } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/SelectField';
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

export default async function AdminAuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const parsed = adminAuditQuerySchema.safeParse({
    action: firstParam(raw.action),
    page: firstParam(raw.page),
  });
  const filters = parsed.success ? parsed.data : { page: 1 };
  const query = (page?: number) =>
    toQueryString({ action: filters.action, page: page && page > 1 ? page : undefined });
  await requireAdmin(locale, `/admin/audit${query(filters.page)}`);
  const list = await serverApi<AuditLogList>(
    `/admin/activity/audit${toQueryString({ ...filters })}`,
  );
  const t = await getTranslations('admin.audit');
  const format = await getFormatter();

  return (
    <div className="flex flex-col gap-6 pb-8">
      <AdminHeader title={t('title')} lead={t('lead')} />
      <form className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-4 shadow-1 sm:flex-row sm:items-end sm:p-5">
        <SelectField
          className="sm:w-80"
          label={t('action')}
          name="action"
          defaultValue={filters.action ?? ''}
          options={[
            { value: '', label: t('allActions') },
            ...AUDIT_ACTIONS.map((value) => ({
              value,
              label: t(`actions.${value.replace('.', '_') as 'member_update'}`),
            })),
          ]}
        />
        <button type="submit" className={buttonClasses()}>
          {t('apply')}
        </button>
        {filters.action ? (
          <Link
            href="/admin/audit"
            className={buttonClasses({ variant: 'quiet', className: 'px-2' })}
          >
            {t('clear')}
          </Link>
        ) : null}
      </form>
      {list.items.length === 0 ? (
        <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-panel border border-line bg-surface">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">{t('title')}</caption>
            <thead className="border-b border-line text-xs text-fg-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('columns.time')}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('columns.admin')}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('columns.action')}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('columns.target')}
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  {t('columns.ip')}
                </th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((item) => (
                <tr key={item.id} className="border-b border-line/60 last:border-0">
                  <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                    <time dateTime={item.createdAt}>
                      {format.dateTime(new Date(item.createdAt), {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                  </td>
                  <td className="px-4 py-3">
                    {item.actorId ? (
                      <Link
                        href={`/admin/members/${item.actorId}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {item.actorName}
                      </Link>
                    ) : (
                      <span className="text-fg-subtle">{t('deletedAdmin')}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-surface-3 px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
                      {t(`actions.${item.action.replace('.', '_') as 'member_update'}`)}
                    </span>
                  </td>
                  <td className="max-w-[22rem] px-4 py-3 break-words text-fg-muted">
                    {item.targetLabel ?? '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-fg-subtle">
                    {item.ipMasked ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(page) => `/admin/audit${query(page)}`}
      />
    </div>
  );
}

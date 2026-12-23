import { MENTOR_STATUSES, type MentorCardList, type MentorStatus } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MentorDecision } from '@/components/admin/MentorDecision';
import { Pagination } from '@/components/admin/Pagination';
import { ButtonLink } from '@/components/ui/Button';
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
  const t = await getTranslations({ locale, namespace: 'admin.mentors' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function AdminMentorsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const statusParam = firstParam(raw.status);
  const status = (MENTOR_STATUSES as readonly string[]).includes(statusParam ?? '')
    ? (statusParam as MentorStatus)
    : 'pending';
  const page = Number(firstParam(raw.page)) || 1;
  await requireAdmin(locale, '/admin/mentors');
  const [list, t, tAll] = await Promise.all([
    serverApi<MentorCardList>(
      `/admin/mentors${toQueryString({ status, page: page > 1 ? page : undefined })}`,
    ),
    getTranslations('admin.mentors'),
    getTranslations(),
  ]);
  const tab =
    'inline-flex min-h-10 items-center rounded-full px-4 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-1';

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-title">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </div>
        <ButtonLink href="/admin/mentors/new">{t('add')}</ButtonLink>
      </div>
      <nav aria-label={t('filterLabel')}>
        <ul className="inline-flex flex-wrap gap-1 rounded-full bg-surface-2 p-1">
          {MENTOR_STATUSES.map((s) => (
            <li key={s}>
              <Link
                href={`/admin/mentors?status=${s}`}
                aria-current={s === status ? 'page' : undefined}
                className={tab}
              >
                {tAll(`mentors.apply.status.${s}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {list.items.length === 0 ? (
        <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2">
          {list.items.map((m) => (
            <li
              key={m.id}
              className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link
                    href={`/admin/members/${m.id}`}
                    className="font-semibold underline-offset-4 hover:underline"
                  >
                    {m.name}
                  </Link>
                  <p className="text-sm text-fg-muted">
                    {[m.mentor.role, m.mentor.company].filter(Boolean).join(' · ')} ·{' '}
                    {tAll('mentors.years', { count: m.mentor.yearsExperience })}
                  </p>
                </div>
                <MentorDecision
                  memberId={m.id}
                  status={m.mentor.status}
                  featured={m.mentor.featured}
                />
              </div>
              <ul className="flex flex-wrap gap-1.5">
                {m.mentor.expertise.map((x) => (
                  <li key={x} className="rounded-full border border-line px-2.5 py-0.5 text-xs">
                    {x}
                  </li>
                ))}
              </ul>
              <p className="text-sm whitespace-pre-line text-fg-muted">{m.mentor.topics}</p>
              <p className="text-sm">
                <Link
                  href={`/admin/mentors/${m.id}`}
                  className="text-accent underline-offset-4 hover:underline"
                >
                  {t('edit')}
                </Link>
                {' · '}
                {m.mentor.calendlyUrl ? (
                  <a
                    href={m.mentor.calendlyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline-offset-4 hover:underline"
                  >
                    Calendly ↗
                  </a>
                ) : (
                  <span className="text-danger">{t('noCalendly')}</span>
                )}
                {m.mentor.status === 'approved' ? (
                  <>
                    {' '}
                    ·{' '}
                    <Link
                      href={`/mentorship/${m.handle}`}
                      className="text-accent underline-offset-4 hover:underline"
                    >
                      {t('programPage')}
                    </Link>
                  </>
                ) : null}
              </p>
              <p className="text-xs text-fg-subtle">
                {t('meta', {
                  sessions: m.mentor.sessionsCompleted,
                  capacity: m.mentor.monthlyCapacity,
                  rating: m.mentor.rating ?? '—',
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(n) => `/admin/mentors${toQueryString({ status, page: n > 1 ? n : undefined })}`}
      />
    </div>
  );
}

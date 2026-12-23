import {
  APPLICATION_STAGES,
  type AdminProgramOverview,
  type ApplicationList,
  type ApplicationStage,
  type MentorBookingList,
  type SessionFeedbackList,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { ApplicationCard } from '@/components/admin/ApplicationCard';
import { ApplicationImport } from '@/components/admin/ApplicationImport';
import { KpiTile } from '@/components/admin/KpiTile';
import { Pagination } from '@/components/admin/Pagination';
import { ButtonLink } from '@/components/ui/Button';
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
  const t = await getTranslations({ locale, namespace: 'admin.mentorship' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function AdminMentorshipPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const mentor = firstParam(raw.mentor);
  const rawTab = firstParam(raw.tab);
  // A mentor filter only makes sense for bookings and feedback.
  const tab =
    rawTab === 'feedback' || rawTab === 'bookings' ? rawTab : mentor ? 'bookings' : 'applications';
  const stage = APPLICATION_STAGES.find((s) => s === firstParam(raw.stage));
  const page = Number(firstParam(raw.page)) || 1;
  await requireAdmin(locale, '/admin/mentorship');
  const q = toQueryString({ mentor, page: page > 1 ? page : undefined });
  const [overview, applications, bookings, feedback, t, format] = await Promise.all([
    serverApi<AdminProgramOverview>('/admin/mentorship/overview'),
    tab === 'applications'
      ? serverApi<ApplicationList>(
          `/admin/mentorship/applications${toQueryString({ stage, page: page > 1 ? page : undefined })}`,
        )
      : null,
    tab === 'bookings' ? serverApi<MentorBookingList>(`/admin/mentorship/bookings${q}`) : null,
    tab === 'feedback' ? serverApi<SessionFeedbackList>(`/admin/mentorship/feedback${q}`) : null,
    getTranslations('admin.mentorship'),
    getFormatter(),
  ]);
  const number = (n: number) => format.number(n);
  const tabCls =
    'inline-flex min-h-10 items-center rounded-full px-4 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-1';
  const link = (next: Record<string, string | undefined>) =>
    `/admin/mentorship${toQueryString({ mentor, stage, tab: tab === 'applications' ? undefined : tab, ...next })}`;
  const list = applications ?? bookings ?? feedback;

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-title">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/admin/mentors" variant="secondary">
            {t('manageMentors')}
          </ButtonLink>
          <ButtonLink href="/admin/settings#s-mentorship" variant="secondary">
            {t('programSettings')}
          </ButtonLink>
          <ButtonLink href="/mentorship" variant="secondary">
            {t('viewPage')}
          </ButtonLink>
          <ButtonLink href="/admin/mentors/new">{t('addMentor')}</ButtonLink>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <KpiTile
          label={t('kpi.bookings30')}
          value={number(overview.bookings30d)}
          hint={t('kpi.total', { count: overview.bookingsTotal })}
        />
        <KpiTile label={t('kpi.feedback')} value={number(overview.feedbackTotal)} />
        <KpiTile
          label={t('kpi.rating')}
          value={overview.averageRating === null ? '—' : `${overview.averageRating} / 5`}
        />
        <KpiTile
          label={t('kpi.recommend')}
          value={
            overview.recommendRate === null
              ? '—'
              : format.number(overview.recommendRate, { style: 'percent' })
          }
        />
        <KpiTile label={t('kpi.mentors')} value={number(overview.byMentor.length)} />
      </dl>

      <div className="grid gap-5 lg:grid-cols-2">
        <section
          aria-labelledby="by-mentor"
          className="rounded-panel border border-line bg-surface p-5"
        >
          <h2 id="by-mentor" className="mb-3 font-semibold">
            {t('byMentor')}
          </h2>
          {overview.byMentor.length ? (
            <ul className="flex flex-col divide-y divide-line text-sm">
              {overview.byMentor.map((m) => (
                <li key={m.handle} className="flex items-center justify-between gap-3 py-2">
                  <Link
                    href={`/admin/mentorship${toQueryString({ mentor: m.handle })}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {m.name}
                  </Link>
                  <span className="text-fg-muted tabular-nums">
                    {t('mentorRow', { bookings: m.bookings, rating: m.rating ?? '—' })}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{t('noMentors')}</p>
          )}
        </section>
        <section
          aria-labelledby="by-source"
          className="rounded-panel border border-line bg-surface p-5"
        >
          <h2 id="by-source" className="mb-3 font-semibold">
            {t('bySource')}
          </h2>
          {overview.bySource.length ? (
            <ul className="flex flex-col gap-2 text-sm">
              {overview.bySource.map((s) => {
                const max = overview.bySource[0]!.count || 1;
                return (
                  <li key={s.label} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 capitalize">{s.label}</span>
                    <span className="h-2 flex-1 rounded-full bg-surface-3">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${(s.count / max) * 100}%` }}
                      />
                    </span>
                    <span className="w-8 text-right tabular-nums">{s.count}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-fg-muted">{t('noBookings')}</p>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label={t('tabsLabel')}>
          <ul className="inline-flex gap-1 rounded-full bg-surface-2 p-1">
            <li>
              <Link
                href="/admin/mentorship"
                aria-current={tab === 'applications' ? 'page' : undefined}
                className={tabCls}
              >
                {t('applications.tab')}
              </Link>
            </li>
            <li>
              <Link
                href={`/admin/mentorship${toQueryString({ mentor, tab: 'bookings' })}`}
                aria-current={tab === 'bookings' ? 'page' : undefined}
                className={tabCls}
              >
                {t('bookings')}
              </Link>
            </li>
            <li>
              <Link
                href={`/admin/mentorship${toQueryString({ mentor, tab: 'feedback' })}`}
                aria-current={tab === 'feedback' ? 'page' : undefined}
                className={tabCls}
              >
                {t('feedback')}
              </Link>
            </li>
          </ul>
        </nav>
        {mentor ? (
          <Link
            href={link({ mentor: undefined })}
            className="text-sm text-accent underline-offset-4 hover:underline"
          >
            {t('clearFilter', { handle: mentor })}
          </Link>
        ) : null}
      </div>

      {applications ? (
        <>
          <ApplicationImport open={!stage && applications.total === 0} />
          <nav aria-label={t('applications.stageLabel')}>
            <ul className="flex flex-wrap gap-2">
              {([undefined, ...APPLICATION_STAGES] as (ApplicationStage | undefined)[]).map((s) => (
                <li key={s ?? 'all'}>
                  <Link
                    href={`/admin/mentorship${toQueryString({ stage: s })}`}
                    aria-current={stage === s ? 'page' : undefined}
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-fg-muted hover:text-fg aria-[current=page]:border-primary aria-[current=page]:text-fg"
                  >
                    {s ? t(`applications.stages.${s}`) : t('applications.all')}
                    <span className="tabular-nums">
                      {s
                        ? applications.counts[s]
                        : Object.values(applications.counts).reduce((a, b) => a + b, 0)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {applications.items.length ? (
            <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
              {applications.items.map((item) => (
                <ApplicationCard
                  key={item.id}
                  item={item}
                  when={format.dateTime(new Date(item.submittedAt), {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                    timeZone: 'Asia/Baku',
                  })}
                />
              ))}
            </ul>
          ) : (
            <p className="rounded-panel border border-line p-6 text-fg-muted">
              {t('applications.none')}
            </p>
          )}
        </>
      ) : null}

      {tab === 'bookings' && bookings ? (
        bookings.items.length ? (
          <div className="overflow-x-auto rounded-panel border border-line">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-surface-2 text-left text-fg-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('col.when')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('col.mentor')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('col.participant')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('col.topic')}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {t('col.source')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {bookings.items.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-fg-muted">
                      {format.dateTime(new Date(b.createdAt), {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'Asia/Baku',
                      })}
                    </td>
                    <td className="px-4 py-3">{b.mentor.name}</td>
                    <td className="px-4 py-3">
                      {b.member ? (
                        <>
                          <p>{b.member.name}</p>
                          <p className="text-fg-muted">{b.member.email}</p>
                        </>
                      ) : (
                        <span className="text-fg-muted">{t('guest')}</span>
                      )}
                    </td>
                    <td className="max-w-80 px-4 py-3">{b.topic || '—'}</td>
                    <td className="px-4 py-3 capitalize">{b.source || 'direct'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-panel border border-line p-6 text-fg-muted">{t('noBookings')}</p>
        )
      ) : null}

      {tab === 'feedback' && feedback ? (
        feedback.items.length ? (
          <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
            {feedback.items.map((f) => (
              <li key={f.id} className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 font-semibold',
                      f.rating >= 4
                        ? 'bg-success-soft text-success'
                        : f.rating <= 2
                          ? 'bg-danger-soft text-danger'
                          : 'bg-surface-3',
                    )}
                  >
                    {f.rating} / 5
                  </span>
                  <span className="font-semibold">{f.mentor.name}</span>
                  {f.recommend !== null ? (
                    <span className="text-fg-muted">
                      {f.recommend ? t('recommends') : t('notRecommends')}
                    </span>
                  ) : null}
                  <span className="ml-auto text-fg-subtle">
                    {[f.name, f.email].filter(Boolean).join(' · ') || t('guest')} ·{' '}
                    {format.relativeTime(new Date(f.createdAt))}
                  </span>
                </div>
                {f.comment ? <p className="whitespace-pre-line">{f.comment}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-panel border border-line p-6 text-fg-muted">{t('noFeedback')}</p>
        )
      ) : null}

      {list ? (
        <Pagination
          page={list.page}
          totalPages={list.totalPages}
          href={(n) => link({ page: n > 1 ? String(n) : undefined })}
        />
      ) : null}
    </div>
  );
}

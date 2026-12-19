import {
  FEEDBACK_KINDS,
  type FeedbackKind,
  type FeedbackList,
  type FeedbackOverview,
} from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Pagination } from '@/components/admin/Pagination';
import { Stars } from '@/components/community/Stars';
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
  const t = await getTranslations({ locale, namespace: 'admin.feedback' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function AdminFeedbackPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = await searchParams;
  const kindParam = firstParam(raw.kind);
  const kind = (FEEDBACK_KINDS as readonly string[]).includes(kindParam ?? '')
    ? (kindParam as FeedbackKind)
    : undefined;
  const low = firstParam(raw.low) === '1';
  const page = Number(firstParam(raw.page)) || 1;
  await requireAdmin(locale, '/admin/feedback');
  const query = (p?: number) =>
    toQueryString({ kind, maxRating: low ? 3 : undefined, page: p && p > 1 ? p : undefined });
  const [overview, list, t, format] = await Promise.all([
    serverApi<FeedbackOverview>('/admin/feedback/overview'),
    serverApi<FeedbackList>(`/admin/feedback${query(page)}`),
    getTranslations('admin.feedback'),
    getFormatter(),
  ]);
  const tab =
    'inline-flex min-h-10 items-center rounded-full px-4 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-1';
  const link = (k?: FeedbackKind, l = low) =>
    `/admin/feedback${toQueryString({ kind: k, low: l ? 1 : undefined })}`;

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-title">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-panel border border-line bg-surface p-4">
          <dt className="text-sm text-fg-muted">{t('nps')}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{overview.nps ?? '—'}</dd>
          <dd className="text-xs text-fg-subtle">
            {t('responses', { count: overview.npsResponses })}
          </dd>
        </div>
        {overview.summaries.map((s) => {
          const max = Math.max(1, ...s.distribution);
          return (
            <div key={s.kind} className="rounded-panel border border-line bg-surface p-4">
              <dt className="text-sm text-fg-muted">{t(`kinds.${s.kind}`)}</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {s.average ?? '—'}
                <span className="ml-1 text-sm font-normal text-fg-subtle">/ 5 · {s.count}</span>
              </dd>
              <dd>
                <ul className="mt-2 flex h-10 items-end gap-1" aria-label={t('distribution')}>
                  {s.distribution.map((n, i) => (
                    <li
                      key={i}
                      className="flex flex-1 flex-col items-center gap-0.5"
                      title={`${i + 1}★: ${n}`}
                    >
                      <span
                        className="w-full rounded-sm bg-primary/70"
                        style={{ height: `${Math.max(2, (n / max) * 28)}px` }}
                      />
                      <span className="text-[0.625rem] text-fg-subtle">
                        {i + 1}
                        <span className="sr-only">★: {n}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          );
        })}
      </dl>

      <nav aria-label={t('filterLabel')} className="flex flex-wrap items-center gap-3">
        <ul className="inline-flex flex-wrap gap-1 rounded-full bg-surface-2 p-1">
          <li>
            <Link href={link(undefined)} aria-current={!kind ? 'page' : undefined} className={tab}>
              {t('all')}
            </Link>
          </li>
          {FEEDBACK_KINDS.map((k) => (
            <li key={k}>
              <Link href={link(k)} aria-current={kind === k ? 'page' : undefined} className={tab}>
                {t(`kinds.${k}`)}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={link(kind, !low)}
          aria-pressed={low}
          className="inline-flex min-h-10 items-center rounded-full border border-line-strong px-4 text-sm aria-pressed:border-danger aria-pressed:text-danger"
        >
          {t('lowOnly')}
        </Link>
      </nav>

      {list.items.length === 0 ? (
        <p className="rounded-panel border border-line p-6 text-fg-muted">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-panel border border-line bg-surface">
          {list.items.map((f) => (
            <li key={f.id} className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <Stars value={f.rating} label={t('ratingLabel', { rating: f.rating })} />
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs">
                  {t(`kinds.${f.kind}`)}
                </span>
                {f.target ? <span className="font-semibold">{f.target.label}</span> : null}
                {f.nps !== null ? <span className="text-fg-muted">NPS {f.nps}</span> : null}
                <span className="ml-auto text-fg-subtle">
                  {f.author ? f.author.name : t('anonymous')} ·{' '}
                  {format.relativeTime(new Date(f.createdAt))}
                </span>
              </div>
              {f.comment ? <p className="whitespace-pre-line">{f.comment}</p> : null}
              {f.tags.length ? (
                <ul className="flex flex-wrap gap-1.5">
                  {f.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-full border border-line px-2 py-0.5 text-xs text-fg-muted"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        href={(n) => `/admin/feedback${query(n)}`}
      />
    </div>
  );
}

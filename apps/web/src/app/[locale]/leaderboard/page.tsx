import { POINT_RULES, type LeaderboardEntry } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Avatar } from '@/components/ui/Avatar';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'leaderboard' });
  return { title: t('title'), description: t('lead') };
}

export default async function LeaderboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ period?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const period = (await searchParams).period === '30d' ? '30d' : 'all';
  const [t, tAll, rows] = await Promise.all([
    getTranslations('leaderboard'),
    getTranslations(),
    serverApi<LeaderboardEntry[]>(`/leaderboard?period=${period}`).catch(() => null),
  ]);
  const tab =
    'inline-flex min-h-10 items-center rounded-full px-5 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-1';

  return (
    <Container className="grid gap-10 pt-10 pb-8 md:pt-16 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <header className="flex flex-col gap-3">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1 className="font-display text-display">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </header>
        <nav aria-label={t('periodLabel')}>
          <ul className="inline-flex gap-1 rounded-full bg-surface-2 p-1">
            <li>
              <Link
                href="/leaderboard"
                aria-current={period === 'all' ? 'page' : undefined}
                className={tab}
              >
                {t('allTime')}
              </Link>
            </li>
            <li>
              <Link
                href="/leaderboard?period=30d"
                aria-current={period === '30d' ? 'page' : undefined}
                className={tab}
              >
                {t('last30')}
              </Link>
            </li>
          </ul>
        </nav>
        {rows === null ? (
          <p
            role="status"
            className="rounded-panel border border-line p-8 text-center text-fg-muted"
          >
            {t('unavailable')}
          </p>
        ) : rows.length === 0 ? (
          <p className="rounded-panel border border-dashed border-line-strong p-10 text-center text-fg-muted">
            {t('empty')}
          </p>
        ) : (
          <ol className="flex flex-col overflow-hidden rounded-panel border border-line bg-surface shadow-1">
            {rows.map((row) => (
              <li
                key={row.handle}
                className={cn(
                  'flex items-center gap-4 border-b border-line px-4 py-3 last:border-0 sm:px-5',
                  row.rank <= 3 && 'bg-primary-soft/40',
                )}
              >
                <span
                  className={cn(
                    'w-7 text-center font-mono text-sm tabular-nums',
                    row.rank <= 3 ? 'font-bold text-accent' : 'text-fg-subtle',
                  )}
                >
                  {row.rank}
                </span>
                <Avatar name={row.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/members/${row.handle}`}
                    className="block truncate font-semibold underline-offset-4 hover:underline"
                  >
                    {row.name}
                  </Link>
                  <p className="truncate text-sm text-fg-muted">
                    {row.headline || tAll('gamification.level', { level: row.level })}
                  </p>
                </div>
                <span className="text-right">
                  <span className="block font-semibold tabular-nums">{row.points}</span>
                  <span className="text-xs text-fg-subtle">{t('pts')}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="flex flex-col gap-4 rounded-panel border border-line bg-surface p-6 shadow-1">
          <h2 className="font-semibold">{t('howTitle')}</h2>
          <p className="text-sm text-fg-muted">{t('howLead')}</p>
          <ul className="flex flex-col divide-y divide-line text-sm">
            {Object.entries(POINT_RULES).map(([action, points]) => (
              <li key={action} className="flex items-center justify-between gap-3 py-2">
                <span>{tAll(`gamification.actions.${action as keyof typeof POINT_RULES}`)}</span>
                <span className="font-semibold text-success tabular-nums">+{points}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </Container>
  );
}

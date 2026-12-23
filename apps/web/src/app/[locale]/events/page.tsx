import type { EventList, EventSummary } from '@strativu/shared';
import type { Metadata } from 'next';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { EventCard } from '@/components/community/cards';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'events' });
  return {
    title: t('title'),
    description: t('lead'),
    alternates: { canonical: `/${locale}/events` },
  };
}

export default async function EventsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ when?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const when = (await searchParams).when === 'past' ? 'past' : 'upcoming';
  const [t, format, list] = await Promise.all([
    getTranslations('events'),
    getFormatter(),
    publicApi<EventList>(`/events?when=${when}`, 60),
  ]);

  // Group by month, as on Luma.
  const groups = new Map<string, EventSummary[]>();
  for (const event of list?.items ?? []) {
    const key = format.dateTime(new Date(event.startsAt), {
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Baku',
    });
    groups.set(key, [...(groups.get(key) ?? []), event]);
  }
  const tab =
    'inline-flex min-h-10 items-center rounded-full px-5 text-sm text-fg-muted hover:text-fg aria-[current=page]:bg-surface aria-[current=page]:text-fg aria-[current=page]:shadow-1';

  return (
    <Container className="flex flex-col gap-10 pt-10 pb-8 md:pt-16">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="eyebrow">{t('eyebrow')}</p>
          <h1 className="font-display text-display text-balance">{t('title')}</h1>
          <p className="text-lead text-fg-muted">{t('lead')}</p>
        </div>
        <nav aria-label={t('filterLabel')}>
          <ul className="inline-flex gap-1 rounded-full bg-surface-2 p-1">
            <li>
              <Link
                href="/events"
                aria-current={when === 'upcoming' ? 'page' : undefined}
                className={cn(tab)}
              >
                {t('upcoming')}
              </Link>
            </li>
            <li>
              <Link
                href="/events?when=past"
                aria-current={when === 'past' ? 'page' : undefined}
                className={cn(tab)}
              >
                {t('past')}
              </Link>
            </li>
          </ul>
        </nav>
      </header>

      <Link
        href="/mentorship"
        className="group flex flex-col gap-2 rounded-panel bg-primary p-6 text-on-primary sm:flex-row sm:items-center sm:justify-between sm:gap-8"
      >
        <span className="flex flex-col gap-1">
          <span className="text-heading font-semibold">{t('program.title')}</span>
          <span>{t('program.body')}</span>
        </span>
        <span className="shrink-0 font-semibold underline underline-offset-4">
          {t('program.cta')}
        </span>
      </Link>

      {list === null ? (
        <p role="status" className="rounded-panel border border-line p-8 text-center text-fg-muted">
          {t('unavailable')}
        </p>
      ) : list.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-panel border border-dashed border-line-strong p-10 text-center">
          <p className="text-heading font-semibold">
            {when === 'upcoming' ? t('emptyTitle') : t('emptyPast')}
          </p>
          <p className="max-w-md text-fg-muted">{t('emptyBody')}</p>
        </div>
      ) : (
        [...groups].map(([month, events]) => (
          <section key={month} aria-labelledby={`m-${month}`} className="flex flex-col gap-4">
            <h2
              id={`m-${month}`}
              className="flex items-center gap-3 text-sm font-semibold text-fg-muted capitalize"
            >
              <span
                aria-hidden="true"
                className="h-1 w-5 rounded-full bg-[image:var(--gradient-brand)]"
              />
              {month}
            </h2>
            <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {events.map((event) => (
                <li key={event.id} className="flex [&>article]:flex-1">
                  <EventCard event={event} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Container>
  );
}

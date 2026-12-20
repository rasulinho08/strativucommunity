import type { EventList } from '@strativu/shared';
import { getFormatter, getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api/public';

/** Upcoming events as a quiet, Luma-style list (date · title · time and place). Cached 5 min. */
export async function JoinAndEvents() {
  const [t, format, locale, list] = await Promise.all([
    getTranslations('home'),
    getFormatter(),
    getLocale(),
    publicApi<EventList>('/events?when=upcoming', 300),
  ]);
  const upcoming = (list?.items ?? []).slice(0, 4);
  const lang = locale === 'en' ? 'en' : 'az';

  return (
    <section aria-labelledby="events-title" className="border-t border-line/60">
      <Container className="grid gap-10 py-24 md:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
        <div className="flex flex-col items-start gap-4">
          <p className="eyebrow">{t('events.eyebrow')}</p>
          <h2 id="events-title" className="font-display text-title text-balance">
            {t('events.title')}
          </h2>
          <Link
            href="/events"
            className="text-sm font-semibold text-accent underline-offset-4 hover:underline"
          >
            {t('events.all')} →
          </Link>
        </div>
        {upcoming.length ? (
          <ul className="flex flex-col">
            {upcoming.map((event) => {
              const start = new Date(event.startsAt);
              return (
                <li
                  key={event.id}
                  className="group relative grid grid-cols-[4.5rem_minmax(0,1fr)] gap-5 border-t border-line py-5 last:border-b"
                >
                  <p className="flex flex-col leading-tight">
                    <span className="text-sm font-semibold">
                      {format.dateTime(start, {
                        day: 'numeric',
                        month: 'short',
                        timeZone: 'Asia/Baku',
                      })}
                    </span>
                    <span className="text-sm text-fg-subtle">
                      {format.dateTime(start, { weekday: 'short', timeZone: 'Asia/Baku' })}
                    </span>
                  </p>
                  <div className="flex min-w-0 flex-col gap-1">
                    <Link
                      href={`/events/${event.slug}`}
                      className="truncate font-semibold after:absolute after:inset-0 group-hover:text-accent"
                    >
                      {event.title}
                    </Link>
                    <p className="truncate text-sm text-fg-muted">
                      {format.dateTime(start, {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Asia/Baku',
                      })}
                      {' · '}
                      {event.typeName[lang]}
                      {event.location ? ` · ${event.location}` : ''}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-col gap-2 border-t border-b border-line py-10">
            <p className="font-semibold">{t('events.emptyTitle')}</p>
            <p className="max-w-[52ch] text-fg-muted">{t('events.emptyBody')}</p>
          </div>
        )}
      </Container>
    </section>
  );
}

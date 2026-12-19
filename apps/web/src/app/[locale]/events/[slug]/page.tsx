import type { EventDetail } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server';
import { Markdown } from '@/components/blog/Markdown';
import { EventActions } from '@/components/community/EventActions';
import { FeedbackForm } from '@/components/community/FeedbackForm';
import { ShareButtons } from '@/components/community/ShareButtons';
import { Stars } from '@/components/community/Stars';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';
import { publicEnv } from '@/lib/env';

type Params = Promise<{ locale: Locale; slug: string }>;

async function load(slug: string): Promise<EventDetail | null> {
  try {
    return await serverApi<EventDetail>(`/events/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale, slug } = await params;
  const event = await load(slug).catch(() => null);
  if (!event) return { robots: { index: false } };
  return {
    title: event.title,
    description: event.summary || undefined,
    alternates: { canonical: `/${locale}/events/${event.slug}` },
    openGraph: {
      title: event.title,
      description: event.summary || undefined,
      images: event.coverImageUrl ? [event.coverImageUrl] : undefined,
    },
  };
}

export default async function EventPage({ params }: { params: Params }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const event = await load(slug);
  if (!event) notFound();
  const [t, format] = await Promise.all([getTranslations('events'), getFormatter()]);
  const start = new Date(event.startsAt);
  const end = new Date(event.endsAt);
  const ended = end <= new Date();
  const canRate =
    ended &&
    !event.myFeedbackGiven &&
    (event.myRegistration?.status === 'attended' || event.myRegistration?.status === 'registered');
  const url = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')}/${locale}/events/${event.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.startsAt,
    endDate: event.endsAt,
    eventStatus:
      event.status === 'cancelled'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: `https://schema.org/${event.format === 'online' ? 'Online' : event.format === 'hybrid' ? 'Mixed' : 'Offline'}EventAttendanceMode`,
    location:
      event.format === 'online'
        ? { '@type': 'VirtualLocation', url }
        : { '@type': 'Place', name: event.location, address: event.location },
    organizer: {
      '@type': 'Organization',
      name: event.hostName,
      url: publicEnv.NEXT_PUBLIC_SITE_URL,
    },
    description: event.summary,
  };

  return (
    <Container className="flex flex-col gap-8 pt-8 pb-8 md:pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Link
        href="/events"
        className="inline-flex min-h-11 items-center gap-2 self-start text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
      >
        <Icon name="arrowLeft" className="size-4" />
        {t('back')}
      </Link>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
        <article className="flex min-w-0 flex-col gap-8">
          {event.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={event.coverImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="aspect-[2/1] w-full rounded-panel object-cover"
            />
          ) : null}
          <header className="flex flex-col gap-4">
            <p className="eyebrow">
              {t(`types.${event.type}`)} · {t(`formats.${event.format}`)}
            </p>
            <h1 className="font-display text-title text-balance">{event.title}</h1>
            {event.summary ? <p className="text-lead text-fg-muted">{event.summary}</p> : null}
            {event.reviews > 0 && event.rating !== null ? (
              <p className="flex items-center gap-2 text-sm text-fg-muted">
                <Stars value={event.rating} label={t('ratingLabel', { rating: event.rating })} />
                {t('reviews', { rating: event.rating, count: event.reviews })}
              </p>
            ) : null}
          </header>
          {event.description ? <Markdown>{event.description}</Markdown> : null}
          {canRate ? (
            <section
              aria-labelledby="rate"
              className="rounded-panel border border-line bg-surface p-6 shadow-1"
            >
              <h2 id="rate" className="mb-4 text-heading font-semibold">
                {t('rateTitle')}
              </h2>
              <FeedbackForm kind="event" targetId={event.id} />
            </section>
          ) : null}
          <ShareButtons url={url} title={event.title} />
        </article>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-6 shadow-2">
            <dl className="flex flex-col gap-4 text-sm">
              <div>
                <dt className="eyebrow mb-1 text-fg-subtle">{t('when')}</dt>
                <dd className="font-semibold">
                  {format.dateTime(start, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    timeZone: 'Asia/Baku',
                  })}
                </dd>
                <dd className="text-fg-muted">
                  {format.dateTime(start, {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Baku',
                  })}
                  –
                  {format.dateTime(end, {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Baku',
                  })}{' '}
                  {t('bakuTime')}
                </dd>
              </div>
              <div>
                <dt className="eyebrow mb-1 text-fg-subtle">{t('where')}</dt>
                <dd className="font-semibold">
                  {event.format === 'online' ? t('formats.online') : event.location || '—'}
                </dd>
                {event.format === 'hybrid' ? (
                  <dd className="text-fg-muted">{t('alsoOnline')}</dd>
                ) : null}
              </div>
              <div>
                <dt className="eyebrow mb-1 text-fg-subtle">{t('host')}</dt>
                <dd className="font-semibold">{event.hostName}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1 text-fg-subtle">{t('attendance')}</dt>
                <dd className="font-semibold">
                  {event.capacity !== null
                    ? t('seats', { registered: event.registered, capacity: event.capacity })
                    : t('going', { count: event.registered })}
                </dd>
                {event.waitlisted > 0 ? (
                  <dd className="text-fg-muted">
                    {t('waitlistCount', { count: event.waitlisted })}
                  </dd>
                ) : null}
              </div>
            </dl>
            <EventActions initial={event} />
          </div>
        </aside>
      </div>
    </Container>
  );
}

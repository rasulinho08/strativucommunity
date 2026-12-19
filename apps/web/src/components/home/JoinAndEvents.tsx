import type { EventList } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import { Constellation } from '@/components/brand/Constellation';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { Link } from '@/i18n/navigation';
import { publicApi } from '@/lib/api/public';

/**
 * The home page's closing block: one invitation to join (a single primary button) with the
 * upcoming events beside it (official channels are in the floating dock).
 * Shows the next three events (cached for five minutes), or an empty state.
 */
export async function JoinAndEvents() {
  const [t, format, list] = await Promise.all([
    getTranslations('home'),
    getFormatter(),
    publicApi<EventList>('/events?when=upcoming', 300),
  ]);
  const upcoming = (list?.items ?? []).slice(0, 3);

  return (
    <section aria-labelledby="cta-title" className="border-t border-line/60">
      <Container className="pt-16 pb-4 md:pt-20">
        <div className="relative overflow-hidden rounded-panel border border-accent/30 bg-[radial-gradient(90%_130%_at_0%_0%,color-mix(in_oklab,var(--color-accent)_20%,transparent),transparent_55%),radial-gradient(90%_120%_at_100%_100%,color-mix(in_oklab,var(--color-primary)_45%,transparent),transparent_60%)] bg-surface">
          <Constellation className="absolute top-[-8%] left-[28%] hidden h-[116%] w-auto opacity-60 lg:block" />

          <div className="relative grid gap-10 p-5 sm:p-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:p-14">
            <div className="flex flex-col items-start gap-6 px-1 pt-3 sm:p-0">
              <h2 id="cta-title" className="font-display max-w-[22ch] text-title text-balance">
                {t('cta.title')}
              </h2>
              <p className="max-w-[48ch] text-lead text-fg-muted">{t('cta.body')}</p>
              <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-start">
                <ButtonLink href="/signup" size="lg">
                  {t('cta.button')}
                </ButtonLink>
                <p className="text-sm text-fg-muted">{t('hero.ctaNote')}</p>
              </div>
            </div>

            <div className="flex flex-col rounded-panel border border-line bg-canvas/75 shadow-[0_30px_70px_-35px_rgb(0_0_0/0.8)] backdrop-blur-md">
              <div className="flex flex-col gap-5 p-5 sm:p-7">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-[2.75em] shrink-0 items-center justify-center rounded-control border border-accent/30 bg-accent/10 text-accent"
                  >
                    <Icon name="calendar" />
                  </span>
                  <h3 className="text-heading font-semibold">{t('events.title')}</h3>
                </div>
                {upcoming.length ? (
                  <ul className="flex flex-col divide-y divide-line">
                    {upcoming.map((event) => (
                      <li
                        key={event.id}
                        className="relative flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                      >
                        <span className="flex w-12 shrink-0 flex-col items-center rounded-control border border-line py-1 text-center">
                          <span className="font-mono text-[0.625rem] text-accent uppercase">
                            {format.dateTime(new Date(event.startsAt), {
                              month: 'short',
                              timeZone: 'Asia/Baku',
                            })}
                          </span>
                          <span className="text-lg leading-none font-semibold">
                            {format.dateTime(new Date(event.startsAt), {
                              day: 'numeric',
                              timeZone: 'Asia/Baku',
                            })}
                          </span>
                        </span>
                        <span className="min-w-0">
                          <Link
                            href={`/events/${event.slug}`}
                            className="block truncate font-semibold after:absolute after:inset-0 hover:underline"
                          >
                            {event.title}
                          </Link>
                          <span className="block truncate text-sm text-fg-muted">
                            {format.dateTime(new Date(event.startsAt), {
                              weekday: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Asia/Baku',
                            })}
                            {event.location ? ` · ${event.location}` : ''}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col gap-1.5 rounded-control border border-dashed border-field/70 p-4">
                    <p className="font-semibold">{t('events.emptyTitle')}</p>
                    <p className="text-sm text-fg-muted">{t('events.emptyBody')}</p>
                  </div>
                )}
                <Link
                  href="/events"
                  className="self-start text-sm text-accent underline-offset-4 hover:underline"
                >
                  {t('events.all')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

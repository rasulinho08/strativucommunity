import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import { Constellation } from '@/components/brand/Constellation';
import { buttonClasses, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/ui/Icon';
import { channels } from '@/config/channels';
import type { Locale } from '@/i18n/routing';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  // A confirmation page has no value in search results.
  return { title: t('welcomeTitle'), robots: { index: false, follow: true } };
}

/** Shown right after sign-up: next steps are the official channels. */
export default async function WelcomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const featured = channels.filter((channel) => channel.featuredAfterJoin);

  return (
    <div className="relative overflow-hidden">
      <Constellation className="pointer-events-none absolute top-[-6rem] left-1/2 w-[900px] max-w-none -translate-x-1/2 opacity-70" />
      <Container className="relative flex max-w-4xl flex-col gap-10 pt-14 pb-8 md:pt-20">
        <div className="flex flex-col items-center gap-5 text-center">
          <span
            aria-hidden="true"
            className="flex size-[3.5em] items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-accent"
          >
            <Icon name="check" className="size-[1.75em]" />
          </span>
          <h1 className="font-display text-title text-balance">{t('welcome.title')}</h1>
          <p className="max-w-[52ch] text-lead text-fg-muted">{t('welcome.body')}</p>
        </div>

        <section aria-labelledby="channels-title">
          <h2 id="channels-title" className="sr-only">
            {t('welcome.channelsLabel')}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {featured.map((channel, index) => (
              <li
                key={channel.id}
                className="flex flex-col gap-4 rounded-panel border border-line bg-surface/80 p-5 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-[2.75em] shrink-0 items-center justify-center rounded-control border border-accent/30 bg-accent/10 text-accent"
                  >
                    <ChannelLogo id={channel.id} className="size-[1.4em]" />
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <p className="font-semibold">{t(`channels.${channel.id}.name`)}</p>
                    <p className="text-sm text-fg-muted">
                      {t(`channels.${channel.id}.description`)}
                    </p>
                  </div>
                </div>
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    buttonClasses({ variant: index === 0 ? 'primary' : 'secondary' }),
                    'mt-auto w-full',
                  )}
                >
                  {t(`channels.${channel.id}.action`)}
                  <span className="sr-only"> {t('common.opensInNewTab')}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <ButtonLink href="/profile" variant="quiet" className="self-center">
          {t('welcome.profileCta')}
        </ButtonLink>
      </Container>
    </div>
  );
}

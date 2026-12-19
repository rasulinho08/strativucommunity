import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { channels, CONTACT_EMAIL } from '@/config/channels';
import { ChannelLogo } from '@/components/brand/ChannelLogo';
import type { Locale } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contact' });
  return {
    title: t('title'),
    description: t('lead'),
    alternates: { canonical: `/${locale}/contact` },
  };
}

const TOPICS = ['speak', 'host', 'partner', 'mentor', 'press', 'other'] as const;

export default async function ContactPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tAll] = await Promise.all([getTranslations('contact'), getTranslations()]);
  return (
    <Container className="flex flex-col gap-12 pt-14 pb-16 md:pt-20">
      <header className="flex max-w-3xl flex-col gap-4">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-display text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOPICS.map((k) => (
          <li key={k}>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t(`topics.${k}.subject`))}`}
              className="flex h-full flex-col gap-2 rounded-panel border border-line bg-surface p-6 shadow-1 transition-colors hover:border-accent"
            >
              <span className="font-semibold">{t(`topics.${k}.title`)}</span>
              <span className="text-sm text-fg-muted">{t(`topics.${k}.body`)}</span>
              <span className="mt-auto pt-2 text-sm font-semibold text-accent">{t('write')} →</span>
            </a>
          </li>
        ))}
      </ul>
      <section aria-labelledby="channels" className="flex flex-col gap-4">
        <h2 id="channels" className="text-heading font-semibold">
          {t('channelsTitle')}
        </h2>
        <ul className="flex flex-wrap gap-3">
          {channels.map((c) => (
            <li key={c.id}>
              <a
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 hover:border-accent"
              >
                <ChannelLogo id={c.id} className="size-5" />
                {tAll(`channels.${c.id}.name`)}
                <span className="sr-only">{tAll('common.opensInNewTab')}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="text-sm text-fg-muted">{t('email', { email: CONTACT_EMAIL })}</p>
      </section>
    </Container>
  );
}

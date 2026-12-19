import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Container } from '@/components/ui/Container';
import { CONTACT_EMAIL } from '@/config/channels';
import type { Locale } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'conduct' });
  return {
    title: t('title'),
    description: t('lead'),
    alternates: { canonical: `/${locale}/code-of-conduct` },
  };
}

const EXPECT = ['respect', 'inclusive', 'constructive', 'credit', 'privacy'] as const;
const NOT = ['harassment', 'discrimination', 'spam', 'unsolicited', 'recording'] as const;

export default async function ConductPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('conduct');
  return (
    <Container className="flex max-w-3xl flex-col gap-10 pt-14 pb-16 md:pt-20">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-display text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </header>
      <section aria-labelledby="expect" className="flex flex-col gap-4">
        <h2 id="expect" className="text-heading font-semibold">
          {t('expectTitle')}
        </h2>
        <ul className="flex flex-col gap-3">
          {EXPECT.map((k) => (
            <li key={k} className="flex gap-3">
              <span aria-hidden="true" className="text-success">
                ✓
              </span>
              <span>{t(`expect.${k}`)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="not" className="flex flex-col gap-4">
        <h2 id="not" className="text-heading font-semibold">
          {t('notTitle')}
        </h2>
        <ul className="flex flex-col gap-3">
          {NOT.map((k) => (
            <li key={k} className="flex gap-3">
              <span aria-hidden="true" className="text-danger">
                ✕
              </span>
              <span>{t(`not.${k}`)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section
        aria-labelledby="report"
        className="flex flex-col gap-3 rounded-panel border border-line bg-surface p-6"
      >
        <h2 id="report" className="text-heading font-semibold">
          {t('reportTitle')}
        </h2>
        <p className="text-fg-muted">{t('reportBody')}</p>
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(t('reportSubject'))}`}
          className="self-start font-semibold text-accent underline-offset-4 hover:underline"
        >
          {CONTACT_EMAIL}
        </a>
        <p className="text-sm text-fg-muted">{t('consequences')}</p>
      </section>
    </Container>
  );
}

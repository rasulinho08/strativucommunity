import { STRATIVU_URL } from '@/config/channels';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'about' });
  return {
    title: t('title'),
    description: t('lead'),
    alternates: { canonical: `/${locale}/about` },
  };
}

const PATH = ['knowledge', 'connection', 'trust', 'ecosystem'] as const;
const OFFER = ['events', 'mentorship', 'blog', 'people'] as const;
const VALUES = ['open', 'practical', 'generous', 'local'] as const;

export default async function AboutPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('about');
  return (
    <>
      <Container className="flex max-w-4xl flex-col gap-6 pt-14 pb-12 md:pt-20">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-display text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </Container>

      <section aria-labelledby="path" className="border-y border-line/60 bg-surface-2/40">
        <Container className="flex flex-col gap-8 py-16">
          <h2 id="path" className="font-display text-title">
            {t('pathTitle')}
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PATH.map((step, i) => (
              <li
                key={step}
                className="flex flex-col gap-2 rounded-panel border border-line bg-surface p-6"
              >
                <span className="font-mono text-xs text-accent">0{i + 1}</span>
                <h3 className="text-lg font-semibold">{t(`path.${step}.title`)}</h3>
                <p className="text-sm text-fg-muted">{t(`path.${step}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <Container className="grid gap-12 py-16 lg:grid-cols-2">
        <section aria-labelledby="offer" className="flex flex-col gap-5">
          <h2 id="offer" className="font-display text-title">
            {t('offerTitle')}
          </h2>
          <ul className="flex flex-col gap-4">
            {OFFER.map((key) => (
              <li key={key}>
                <p className="font-semibold">{t(`offer.${key}.title`)}</p>
                <p className="text-fg-muted">{t(`offer.${key}.body`)}</p>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="values" className="flex flex-col gap-5">
          <h2 id="values" className="font-display text-title">
            {t('valuesTitle')}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {VALUES.map((key) => (
              <li key={key} className="rounded-panel border border-line bg-surface p-5">
                <p className="font-semibold">{t(`values.${key}.title`)}</p>
                <p className="text-sm text-fg-muted">{t(`values.${key}.body`)}</p>
              </li>
            ))}
          </ul>
        </section>
      </Container>

      <section aria-labelledby="strativu">
        <Container className="pb-16">
          <div className="grid gap-6 rounded-panel border border-line bg-surface p-8 shadow-1 sm:p-10 md:grid-cols-[minmax(0,2fr)_auto] md:items-center">
            <div className="flex flex-col gap-3">
              <p className="eyebrow">{t('byEyebrow')}</p>
              <h2 id="strativu" className="font-display text-title">
                {t('byTitle')}
              </h2>
              <p className="text-fg-muted">{t('byBody')}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={STRATIVU_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 font-semibold hover:border-accent"
              >
                strativu.com ↗
              </a>
              <ButtonLink href="/signup">{t('join')}</ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

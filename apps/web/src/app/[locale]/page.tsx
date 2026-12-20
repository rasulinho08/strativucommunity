import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { use } from 'react';
import { Articles } from '@/components/home/Articles';
import { ChannelDock } from '@/components/home/ChannelDock';
import { CommunityPillars } from '@/components/home/CommunityPillars';
import { Constellation } from '@/components/brand/Constellation';
import { JoinAndEvents } from '@/components/home/JoinAndEvents';
import { PeopleGlyph } from '@/components/brand/PeopleGlyph';
import { ValuePath } from '@/components/home/ValuePath';
import { ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';

/** The six audiences shown on the home page (the form also offers "expert"). */
const AUDIENCES = [
  'student',
  'developer',
  'cybersecurity',
  'product_builder',
  'founder',
  'mentor',
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  // The layout's default title is the home title; set it absolutely to skip the template.
  return { title: { absolute: t('homeTitle') } };
}

export default function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations('home');

  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-[-10%] h-[36rem] w-[36rem] rounded-full bg-primary/12 blur-[140px]"
        />
        <Container className="relative grid gap-12 pt-12 pb-16 md:pt-20 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center lg:gap-16 2xl:gap-24 lg:pb-24">
          <div className="flex flex-col items-start gap-6">
            <h1 id="hero-title" className="font-display max-w-[18ch] text-display text-balance">
              {t('hero.title')}
            </h1>
            <p className="max-w-[52ch] text-lead text-fg-muted">{t('hero.lead')}</p>
            <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-start">
              <ButtonLink href="/signup" size="lg">
                {t('hero.cta')}
              </ButtonLink>
              <p className="text-sm text-fg-muted">{t('hero.ctaNote')}</p>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-panel border border-line bg-[linear-gradient(160deg,color-mix(in_oklab,var(--color-surface)_85%,transparent),color-mix(in_oklab,var(--color-canvas)_60%,transparent))] p-6 sm:p-10">
            <Constellation className="absolute top-[-10%] right-[-25%] w-[110%] opacity-50" />
            <ValuePath className="relative" />
          </div>
        </Container>
      </section>

      {/* Who it's for */}
      <section aria-labelledby="audience-title" className="border-t border-line/60">
        <Container className="grid gap-12 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20">
          <div className="flex flex-col gap-4">
            <h2 id="audience-title" className="font-display text-title text-balance">
              {t('audience.title')}
            </h2>
            <p className="max-w-[40ch] text-fg-muted">{t('audience.lead')}</p>
          </div>
          <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2 2xl:grid-cols-3">
            {AUDIENCES.map((audience) => (
              <li key={audience} className="flex gap-4">
                <PeopleGlyph className="mt-1.5" />
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg font-semibold">{t(`audience.${audience}.title`)}</h3>
                  <p className="text-fg-muted">{t(`audience.${audience}.body`)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <CommunityPillars />

      <Articles />

      <JoinAndEvents />

      <ChannelDock />
    </>
  );
}

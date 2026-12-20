import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Articles } from '@/components/home/Articles';
import { ChannelDock } from '@/components/home/ChannelDock';
import { CommunityPillars } from '@/components/home/CommunityPillars';
import { FinalCta } from '@/components/home/FinalCta';
import { JoinAndEvents } from '@/components/home/JoinAndEvents';
import { NightHero } from '@/components/home/NightHero';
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

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <>
      <NightHero />

      {/* Who it's for — Luma-quiet: no boxes, just a calm two-column list */}
      <section aria-labelledby="audience-title">
        <Container className="grid gap-12 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-20 md:py-28">
          <div className="flex flex-col gap-4">
            <p className="eyebrow">{t('audience.eyebrow')}</p>
            <h2 id="audience-title" className="font-display text-title text-balance">
              {t('audience.title')}
            </h2>
            <p className="max-w-[40ch] text-fg-muted">{t('audience.lead')}</p>
          </div>
          <ul className="grid gap-x-12 sm:grid-cols-2">
            {AUDIENCES.map((audience) => (
              <li key={audience} className="flex flex-col gap-1 border-t border-line py-6">
                <h3 className="font-semibold">{t(`audience.${audience}.title`)}</h3>
                <p className="text-fg-muted">{t(`audience.${audience}.body`)}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <JoinAndEvents />

      <CommunityPillars />

      <Articles />

      <FinalCta />

      <ChannelDock />
    </>
  );
}

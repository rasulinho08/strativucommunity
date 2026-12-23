import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Articles } from '@/components/home/Articles';
import { HomeHero } from '@/components/home/HomeHero';
import { HomePalette } from '@/components/home/HomePalette';
import { Manifesto } from '@/components/home/Manifesto';
import { Programs } from '@/components/home/Programs';
import { SeatCta } from '@/components/home/SeatCta';
import { getShowcase } from '@/components/home/Showcase';
import { JoinAndEvents } from '@/components/home/JoinAndEvents';
import { Socials } from '@/components/home/Socials';
import { SceneStage } from '@/components/scene/SceneStage';
import type { Locale } from '@/i18n/routing';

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
  // A live campaign takes over the first screen; without one the usual hero shows.
  const [campaign, t] = await Promise.all([getShowcase(), getTranslations('home')]);
  const steps = (
    [
      ['events', '/events'],
      ['mentorship', '/mentorship'],
      ['blog', '/blog'],
    ] as const
  ).map(([key, href]) => ({
    key,
    href,
    title: t(`programs.items.${key}.title`),
    body: t(`programs.items.${key}.body`),
    cta: t(`programs.items.${key}.cta`),
  }));

  return (
    <SceneStage>
      <HomeHero campaign={campaign} />
      <Manifesto text={t('manifesto')} />
      <Programs title={t('programs.title')} steps={steps} />
      <JoinAndEvents />
      <HomePalette />
      <Articles />
      <Socials />
      <SeatCta title={t('seat.title')} body={t('seat.body')} button={t('seat.button')} />
    </SceneStage>
  );
}

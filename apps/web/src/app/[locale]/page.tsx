import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Articles } from '@/components/home/Articles';
import { Audience } from '@/components/home/Audience';
import { FinalCta } from '@/components/home/FinalCta';
import { HomeHero } from '@/components/home/HomeHero';
import { Showcase } from '@/components/home/Showcase';
import { JoinAndEvents } from '@/components/home/JoinAndEvents';
import { Socials } from '@/components/home/Socials';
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

  return (
    <>
      <Showcase />
      <HomeHero />
      <Audience />
      <JoinAndEvents />
      <Articles />
      <Socials />
      <FinalCta />
    </>
  );
}

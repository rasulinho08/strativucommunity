import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Manifesto } from '@/components/home/Manifesto';
import { SeatCta } from '@/components/home/SeatCta';
import { Socials } from '@/components/home/Socials';
import { SceneStage } from '@/components/scene/SceneStage';
import { TeamWall } from '@/components/team/TeamWall';
import type { Locale } from '@/i18n/routing';
import { getSettings } from '@/lib/settings';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'team' });
  return { title: t('metaTitle'), description: t('metaDescription') };
}

/** The people behind the community: a wall that builds itself, what they believe, where to find them. */
export default async function TeamPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tc, settings] = await Promise.all([
    getTranslations('team'),
    getTranslations('common'),
    getSettings(),
  ]);
  return (
    <SceneStage>
      <TeamWall
        title={t('title')}
        hint={t('hint')}
        close={t('close')}
        opensInNewTab={tc('opensInNewTab')}
        people={settings.team.members.map((m) => ({
          name: m.name,
          role: (locale === 'en' ? m.roleEn : m.roleAz) || m.roleAz || m.roleEn,
          photo: m.photo || null,
          linkedin: m.linkedin || null,
        }))}
      />
      <Manifesto text={t('belief')} />
      <Socials />
      <SeatCta title={t('ctaTitle')} body={t('ctaBody')} button={t('ctaButton')} />
    </SceneStage>
  );
}

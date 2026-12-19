import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { OG_SIZE, ogCard } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Strativu Mentorship Program';

export default async function Image({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'mentorship' });
  return ogCard({
    eyebrow: t('eyebrow'),
    title: t('title'),
    subtitle: t('ogSubtitle'),
    badge: t('ogBadge'),
  });
}

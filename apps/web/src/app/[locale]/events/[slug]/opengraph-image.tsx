import type { EventDetail } from '@strativu/shared';
import { getFormatter, getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { OG_SIZE, ogCard } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Strativu Community event';

export default async function Image({
  params,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
}) {
  const { locale, slug } = await params;
  const [t, format, event] = await Promise.all([
    getTranslations({ locale, namespace: 'events' }),
    getFormatter({ locale }),
    publicApi<EventDetail>(`/events/${encodeURIComponent(slug)}`, 300),
  ]);
  if (!event) return ogCard({ eyebrow: t('eyebrow'), title: t('title') });
  const when = format.dateTime(new Date(event.startsAt), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Baku',
  });
  return ogCard({
    eyebrow: `${event.typeName[locale]} · ${t(`formats.${event.format}`)}`,
    title: event.title,
    subtitle: [when, event.location].filter(Boolean).join(' · '),
    badge: event.registrationOpen ? t('register') : undefined,
  });
}

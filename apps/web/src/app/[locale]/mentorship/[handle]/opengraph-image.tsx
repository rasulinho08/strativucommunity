import type { MentorPage } from '@strativu/shared';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { OG_SIZE, initialsOf, ogCard } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const alt = 'Strativu Mentorship Program mentor';

export default async function Image({
  params,
}: {
  params: Promise<{ locale: Locale; handle: string }>;
}) {
  const { locale, handle } = await params;
  const [t, mentor] = await Promise.all([
    getTranslations({ locale, namespace: 'mentorship' }),
    publicApi<MentorPage>(`/mentorship/mentors/${encodeURIComponent(handle)}`, 300),
  ]);
  if (!mentor) return ogCard({ eyebrow: t('eyebrow'), title: t('title') });
  const m = mentor.mentor;
  return ogCard({
    eyebrow: t('eyebrow'),
    title: mentor.name,
    subtitle: [m.role, m.company].filter(Boolean).join(' · ') || mentor.headline,
    chips: m.expertise,
    badge: t('ogMentorBadge', { minutes: m.sessionMinutes }),
    initials: initialsOf(mentor.name),
  });
}

import type { MentorPage } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SessionFeedbackForm } from '@/components/mentorship/SessionFeedbackForm';
import { Avatar } from '@/components/ui/Avatar';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';
import { publicApi } from '@/lib/api/public';
import { getSettings } from '@/lib/settings';

type Params = Promise<{ locale: Locale; handle: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'mentorship.feedback' });
  return { title: t('title'), robots: { index: false } };
}

export default async function SessionFeedbackPage({ params }: { params: Params }) {
  const { locale, handle } = await params;
  setRequestLocale(locale);
  const [mentor, settings, t] = await Promise.all([
    publicApi<MentorPage>(`/mentorship/mentors/${encodeURIComponent(handle)}`, 60),
    getSettings(),
    getTranslations('mentorship.feedback'),
  ]);
  if (!mentor) notFound();
  return (
    <Container className="flex max-w-2xl flex-col gap-8 pt-10 pb-8 md:pt-16">
      <header className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={mentor.name} size="md" />
          <p className="eyebrow">{t('eyebrow')}</p>
        </div>
        <h1 className="font-display text-title text-balance">
          {t('heading', { name: mentor.name })}
        </h1>
        <p className="text-fg-muted">{t('lead')}</p>
      </header>
      <div className="rounded-panel border border-line bg-surface p-6 shadow-1 sm:p-8">
        {settings.mentorship.feedbackEnabled ? (
          <SessionFeedbackForm mentorHandle={mentor.handle} mentorName={mentor.name} />
        ) : (
          <p>{t('closed')}</p>
        )}
      </div>
    </Container>
  );
}

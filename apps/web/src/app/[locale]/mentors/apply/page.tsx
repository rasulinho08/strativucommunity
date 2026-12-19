import type { MentorProfile } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MentorApplyForm } from '@/components/community/MentorApplyForm';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireUser } from '@/lib/auth/session';
import { cn } from '@/lib/cn';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'mentors.apply' });
  return { title: t('title'), robots: { index: false } };
}

export default async function MentorApplyPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireUser(locale, '/mentors/apply');
  const [existing, t] = await Promise.all([
    serverApi<MentorProfile | null>('/mentors/me').catch(() => null),
    getTranslations('mentors.apply'),
  ]);
  const tone = {
    pending: 'bg-primary-soft text-accent',
    approved: 'bg-success-soft text-success',
    rejected: 'bg-danger-soft text-danger',
    paused: 'bg-surface-3 text-fg-muted',
  };

  return (
    <Container className="grid gap-10 pt-10 pb-8 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
      <div className="flex flex-col gap-4">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-title text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
        <ul className="mt-2 flex flex-col gap-3 text-fg-muted">
          {(['why1', 'why2', 'why3'] as const).map((key) => (
            <li key={key} className="flex gap-3">
              <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
              {t(key)}
            </li>
          ))}
        </ul>
        {existing ? (
          <p
            role="status"
            className={cn(
              'mt-4 self-start rounded-full px-4 py-1.5 text-sm font-semibold',
              tone[existing.status],
            )}
          >
            {t(`status.${existing.status}`)}
          </p>
        ) : null}
      </div>
      <div className="rounded-panel border border-line bg-surface p-6 shadow-1 sm:p-8">
        <MentorApplyForm existing={existing} />
      </div>
    </Container>
  );
}

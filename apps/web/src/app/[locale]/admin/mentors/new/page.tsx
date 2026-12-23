import type { Metadata } from 'next';

import { getTranslations, setRequestLocale } from 'next-intl/server';

import { MentorEditor } from '@/components/admin/MentorEditor';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

import { requireAdmin } from '@/lib/auth/session';

type Params = Promise<{ locale: Locale }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.mentors.editor' });
  return { title: t('newTitle'), robots: { index: false, follow: false } };
}

export default async function NewMentorPage({ params }: { params: Params }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, '/admin/mentors/new');
  const t = await getTranslations('admin.mentors.editor');

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-8">
      <div className="flex flex-col gap-2">
        <Link
          href="/admin/mentors?status=approved"
          className="self-start text-sm text-fg-muted underline-offset-4 hover:underline"
        >
          {t('back')}
        </Link>
        <h1 className="font-display text-title">{t('newTitle')}</h1>
        <p className="text-fg-muted">{t('newLead')}</p>
      </div>
      <MentorEditor mentor={null} />
    </div>
  );
}

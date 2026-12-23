import type { AdminMentorDetail } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { MentorEditor } from '@/components/admin/MentorEditor';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

type Params = Promise<{ locale: Locale; id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.mentors.editor' });
  return { title: t('editTitle'), robots: { index: false, follow: false } };
}

export default async function EditMentorPage({ params }: { params: Params }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, `/admin/mentors/${id}`);
  const t = await getTranslations('admin.mentors.editor');
  const mentor = await serverApi<AdminMentorDetail>(`/admin/mentors/${id}`).catch(() => notFound());
  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-8">
      <div className="flex flex-col gap-2">
        <Link
          href="/admin/mentors?status=approved"
          className="self-start text-sm text-fg-muted underline-offset-4 hover:underline"
        >
          {t('back')}
        </Link>
        <h1 className="font-display text-title">{mentor.name}</h1>
        <p className="text-fg-muted">
          {mentor.hasAccount ? mentor.email : t('noAccount', { email: mentor.email })}
        </p>
      </div>
      <MentorEditor mentor={mentor} />
    </div>
  );
}

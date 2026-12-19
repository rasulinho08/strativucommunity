import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EventForm } from '@/components/admin/EventForm';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { requireAdmin } from '@/lib/auth/session';
import { serverApi } from '@/lib/api/server';
import type { EventCategory } from '@strativu/shared';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.events' });
  return { title: t('new'), robots: { index: false, follow: false } };
}

export default async function NewEventPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, '/admin/events/new');
  const [t, categories] = await Promise.all([
    getTranslations('admin.events'),
    serverApi<EventCategory[]>('/admin/event-categories'),
  ]);
  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-8">
      <Link
        href="/admin/events"
        className="text-sm text-fg-muted underline-offset-4 hover:underline"
      >
        ← {t('title')}
      </Link>
      <h1 className="font-display text-title">{t('new')}</h1>
      <EventForm categories={categories} />
    </div>
  );
}

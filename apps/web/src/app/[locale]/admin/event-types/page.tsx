import type { EventCategory } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EventTypesManager } from '@/components/admin/EventTypesManager';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.eventTypes' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function AdminEventTypesPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, '/admin/event-types');
  const [rows, t] = await Promise.all([
    serverApi<EventCategory[]>('/admin/event-categories'),
    getTranslations('admin.eventTypes'),
  ]);
  return (
    <div className="flex max-w-5xl flex-col gap-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-title">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </div>
      <EventTypesManager initial={rows} />
    </div>
  );
}

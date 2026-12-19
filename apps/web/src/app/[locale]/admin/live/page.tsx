import type { LiveActivity } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { LivePanel } from '@/components/admin/LivePanel';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

export default async function AdminLivePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, '/admin/live');
  const [initial, t] = await Promise.all([
    serverApi<LiveActivity>('/admin/analytics/live'),
    getTranslations('admin.live'),
  ]);
  return (
    <div className="flex flex-col gap-8 pb-8">
      <AdminHeader title={t('title')} lead={t('lead')} />
      <LivePanel initial={initial} />
    </div>
  );
}

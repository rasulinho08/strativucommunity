import type { AdminSpotlightItem } from '@strativu/shared';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { SpotlightManager } from '@/components/admin/SpotlightManager';
import type { Locale } from '@/i18n/routing';
import { serverApi } from '@/lib/api/server';
import { requireAdmin } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'admin.spotlight' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function AdminSpotlightPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin(locale, '/admin/spotlight');
  const [rows, t] = await Promise.all([
    serverApi<AdminSpotlightItem[]>('/admin/spotlight'),
    getTranslations('admin.spotlight'),
  ]);
  return (
    <div className="flex max-w-6xl flex-col gap-8 pb-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-title">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
      </div>
      <SpotlightManager initial={rows} />
    </div>
  );
}

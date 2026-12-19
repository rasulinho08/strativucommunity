import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { CampaignEditor } from '@/components/admin/CampaignEditor';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { requireAdmin } from '@/lib/auth/session';
import { campaignContext } from '@/lib/newsletter-admin';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return { title: t('adminTitle'), robots: { index: false, follow: false } };
}

export default async function NewCampaignPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const me = await requireAdmin(locale, '/admin/newsletter/campaigns/new');
  const [{ recipients, mail }, t] = await Promise.all([
    campaignContext(),
    getTranslations('admin.newsletter'),
  ]);
  return (
    <div className="flex flex-col gap-6 pb-8">
      <Link
        href="/admin/newsletter"
        className="self-start text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline"
      >
        {t('back')}
      </Link>
      <AdminHeader title={t('editor.newTitle')} />
      <CampaignEditor
        recipients={recipients}
        mailConfigured={mail.configured}
        adminEmail={me.email}
      />
    </div>
  );
}

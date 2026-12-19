import type { NewsletterCampaign } from '@strativu/shared';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { CampaignEditor } from '@/components/admin/CampaignEditor';
import { Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { ApiClientError } from '@/lib/api/client';
import { serverApi } from '@/lib/api/server';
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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ locale: Locale; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const me = await requireAdmin(locale, `/admin/newsletter/campaigns/${id}`);
  if (!UUID.test(id)) notFound();
  let campaign: NewsletterCampaign;
  try {
    campaign = await serverApi<NewsletterCampaign>(`/admin/newsletter/campaigns/${id}`);
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) notFound();
    throw error;
  }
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
      <AdminHeader title={campaign.subject} />
      <CampaignEditor
        campaign={campaign}
        recipients={recipients}
        mailConfigured={mail.configured}
        adminEmail={me.email}
      />
    </div>
  );
}

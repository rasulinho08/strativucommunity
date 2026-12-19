import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { TokenAction } from '@/components/newsletter/TokenAction';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'newsletter.unsubscribe' });
  return { title: t('title'), robots: { index: false, follow: false } };
}

export default async function NewsletterUnsubscribePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const raw = (await searchParams).token;
  const token = typeof raw === 'string' && /^[A-Za-z0-9_-]{20,200}$/.test(raw) ? raw : null;
  const t = await getTranslations('newsletter.unsubscribe');

  return (
    <Container className="flex justify-center pt-14 pb-10 md:pt-20">
      <div className="flex w-full max-w-xl flex-col gap-6 rounded-panel border border-line bg-surface p-6 shadow-2 sm:p-10">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-title text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
        <TokenAction kind="unsubscribe" token={token} />
      </div>
    </Container>
  );
}

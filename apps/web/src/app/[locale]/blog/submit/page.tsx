import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PostSubmitForm } from '@/components/community/PostSubmitForm';
import { Container } from '@/components/ui/Container';
import type { Locale } from '@/i18n/routing';
import { requireUser } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'blogSubmit' });
  return { title: t('title'), robots: { index: false } };
}

export default async function BlogSubmitPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireUser(locale, '/blog/submit');
  const t = await getTranslations('blogSubmit');
  return (
    <Container className="grid gap-10 pt-10 pb-8 md:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
      <div className="flex flex-col gap-4">
        <p className="eyebrow">{t('eyebrow')}</p>
        <h1 className="font-display text-title text-balance">{t('title')}</h1>
        <p className="text-lead text-fg-muted">{t('lead')}</p>
        <ul className="mt-2 flex flex-col gap-3 text-sm text-fg-muted">
          {(['rule1', 'rule2', 'rule3'] as const).map((key) => (
            <li key={key} className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary"
              />
              {t(key)}
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-panel border border-line bg-surface p-6 shadow-1 sm:p-8">
        <PostSubmitForm locale={locale} />
      </div>
    </Container>
  );
}

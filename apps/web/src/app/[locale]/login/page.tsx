import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';
import { PeopleGlyph } from '@/components/brand/PeopleGlyph';
import { redirect } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import { getSessionUser, safeReturnPath } from '@/lib/auth/session';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: t('loginTitle'),
    description: t('loginDescription'),
    alternates: { canonical: `/${locale}/login` },
  };
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const returnTo = safeReturnPath((await searchParams).next);
  if (await getSessionUser()) redirect({ href: returnTo ?? '/profile', locale });
  const t = await getTranslations('login');

  return (
    <AuthShell
      narrow
      intro={
        <>
          <PeopleGlyph className="h-9 w-11" />
          <h1 className="font-display text-title">{t('title')}</h1>
          <p className="max-w-[40ch] text-lead text-fg-muted">{t('lead')}</p>
        </>
      }
    >
      <LoginForm returnTo={returnTo} />
    </AuthShell>
  );
}

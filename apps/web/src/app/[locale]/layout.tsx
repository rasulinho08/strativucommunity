import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/manrope';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { HeaderTone } from '@/components/layout/HeaderTone';
import { SeasonalDecor } from '@/components/layout/SeasonalDecor';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getSettings } from '@/lib/settings';
import { PageViewTracker } from '@/components/layout/PageViewTracker';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { ThemeScript } from '@/components/layout/ThemeScript';
import { UtmCapture } from '@/components/layout/UtmCapture';
import { routing } from '@/i18n/routing';
import { publicEnv } from '@/lib/env';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAFBFD' },
    { media: '(prefers-color-scheme: dark)', color: '#03060D' },
  ],
  colorScheme: 'light dark',
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'metadata' });

  return {
    metadataBase: new URL(publicEnv.NEXT_PUBLIC_SITE_URL),
    title: { default: t('homeTitle'), template: t('titleTemplate') },
    description: t('description'),
    applicationName: t('siteName'),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
    },
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      locale: locale === 'az' ? 'az_AZ' : 'en_US',
      images: [{ url: '/brand/og-image.png', width: 1200, height: 630, alt: t('ogImageAlt') }],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@strativucomm',
      images: ['/brand/og-image.png'],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [t, { seasonal }] = await Promise.all([
    getTranslations({ locale, namespace: 'common' }),
    getSettings(),
  ]);

  return (
    // The theme class is set before paint by ThemeScript, so React must not complain about it.
    <html lang={locale} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-primary px-5 py-3 font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {t('skipToContent')}
        </a>
        <NextIntlClientProvider>
          <AuthProvider>
            <UtmCapture />
            <PageViewTracker />
            <AnnouncementBar />
            <SiteHeader />
            <HeaderTone />
            <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
              {children}
            </main>
            <SiteFooter />
            {seasonal.theme === 'new_year' ? <SeasonalDecor snow={seasonal.snow} /> : null}
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

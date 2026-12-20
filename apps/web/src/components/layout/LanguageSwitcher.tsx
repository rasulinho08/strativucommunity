'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

/** One quiet link to the other language, written in that language for screen readers. */
export function LanguageSwitcher() {
  const t = useTranslations('languageSwitcher');
  const locale = useLocale();
  const pathname = usePathname();
  const other = routing.locales.find((code) => code !== locale) ?? routing.defaultLocale;

  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      lang={other}
      className="flex min-h-10 min-w-10 items-center justify-center rounded-lg font-mono text-xs tracking-wider text-fg-muted uppercase transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <span aria-hidden="true">{other}</span>
      <span className="sr-only">{t(other)}</span>
    </Link>
  );
}

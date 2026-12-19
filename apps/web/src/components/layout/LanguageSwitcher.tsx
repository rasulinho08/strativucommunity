'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { cn } from '@/lib/cn';

/** Two plain links (not a dropdown): visible, one tap, and each written in its own language. */
export function LanguageSwitcher() {
  const t = useTranslations('languageSwitcher');
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')}>
      <ul className="flex items-center rounded-full border border-line p-0.5 text-sm">
        {routing.locales.map((code) => {
          const active = code === locale;
          return (
            <li key={code}>
              <Link
                href={pathname}
                locale={code}
                hrefLang={code}
                lang={code}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex min-h-9 min-w-10 items-center justify-center rounded-full px-2.5 uppercase',
                  active ? 'bg-surface-3/80 font-semibold text-fg' : 'text-fg-muted hover:text-fg',
                )}
              >
                <span aria-hidden="true">{code}</span>
                <span className="sr-only">{t(code)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

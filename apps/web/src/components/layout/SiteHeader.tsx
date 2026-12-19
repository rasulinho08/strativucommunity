import { useTranslations } from 'next-intl';
import { AuthNav } from '@/components/auth/AuthNav';
import { Logo } from '@/components/brand/Logo';
import { Container } from '@/components/ui/Container';
import { Link } from '@/i18n/navigation';
import { LanguageSwitcher } from './LanguageSwitcher';

/** Sticky, translucent header. Must fit 320px wide (WCAG 1.4.10 reflow). */
export function SiteHeader() {
  const t = useTranslations('common');

  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-canvas/80 backdrop-blur-md supports-[backdrop-filter]:bg-canvas/65">
      <Container className="flex min-h-16 items-center justify-between gap-3 py-2 sm:min-h-18">
        <Link href="/" aria-label={t('logoHomeLabel')} className="shrink-0 rounded-md">
          <Logo height={30} priority className="h-5 w-auto min-[360px]:h-6 sm:h-[30px]" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <AuthNav />
        </div>
      </Container>
    </header>
  );
}

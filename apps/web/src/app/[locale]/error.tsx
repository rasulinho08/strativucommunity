'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { PeopleGlyph } from '@/components/brand/PeopleGlyph';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { CONTACT_EMAIL } from '@/config/channels';

/** Localized error boundary for pages under [locale] (replaces Next's default message). */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex max-w-2xl flex-col items-start gap-6 py-20 md:py-28">
      <PeopleGlyph className="h-9 w-11" />
      <h1 className="font-display text-title">{t('errorPage.title')}</h1>
      <p className="text-lead text-fg-muted">{t('errorPage.body', { email: CONTACT_EMAIL })}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>{t('errorPage.retry')}</Button>
        <ButtonLink href="/" variant="secondary">
          {t('common.backHome')}
        </ButtonLink>
      </div>
      {error.digest ? (
        <p className="text-xs text-fg-muted">
          {t('errorPage.reference')}: <code>{error.digest}</code>
        </p>
      ) : null}
    </Container>
  );
}

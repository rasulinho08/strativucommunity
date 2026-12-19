'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ApiClientError, confirmNewsletter, unsubscribeNewsletter } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/**
 * Confirm or unsubscribe with the token from an email link. It needs a click on purpose: mail
 * scanners open links automatically, and a GET must never change anything.
 */
export function TokenAction({
  kind,
  token,
}: {
  kind: 'confirm' | 'unsubscribe';
  token: string | null;
}) {
  const t = useTranslations(`newsletter.${kind}`);
  const tErrors = useTranslations('errors');
  const tNewsletter = useTranslations('newsletter');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  if (!token) {
    return (
      <FormAlert tone="error">
        <p>{tNewsletter('invalidLink')}</p>
      </FormAlert>
    );
  }

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const result =
        kind === 'confirm' ? await confirmNewsletter(token) : await unsubscribeNewsletter(token);
      setDone(result.email);
    } catch (caught) {
      setError(
        caught instanceof ApiClientError &&
          (caught.code === 'NEWSLETTER_TOKEN_INVALID' || caught.code === 'VALIDATION_FAILED')
          ? tNewsletter('invalidLink')
          : commonApiErrorMessage(caught, tErrors),
      );
    } finally {
      setBusy(false);
      focusSoon(alertRef);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-start gap-6">
        <FormAlert tone="success" ref={alertRef}>
          <p className="font-semibold">{t('doneTitle')}</p>
          <p className="text-fg-muted">{t('doneBody', { email: done })}</p>
        </FormAlert>
        <ButtonLink href="/blog" variant="secondary">
          {tNewsletter('toBlog')}
        </ButtonLink>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void run();
      }}
      className="flex flex-col items-start gap-5"
    >
      {error ? (
        <FormAlert tone="error" ref={alertRef}>
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <SubmitButton
        busy={busy}
        busyLabel={t('busy')}
        variant={kind === 'confirm' ? 'primary' : 'secondary'}
      >
        {t('button')}
      </SubmitButton>
    </form>
  );
}

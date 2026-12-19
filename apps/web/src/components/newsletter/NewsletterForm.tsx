'use client';

import { newsletterSubscribeSchema } from '@strativu/shared';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useId, useRef, useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Link } from '@/i18n/navigation';
import { subscribeNewsletter } from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/** Email + explicit consent. The API sends a confirmation email (double opt-in). */
export function NewsletterForm({ source, className }: { source: string; className?: string }) {
  const t = useTranslations('newsletter.form');
  const tErrors = useTranslations('errors');
  const locale = useLocale();
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<'email' | 'consent' | null>(null);
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setResult(null);
    const parsed = newsletterSubscribeSchema.safeParse({
      email,
      language: locale,
      consent,
      source,
    });
    if (!parsed.success) {
      const first = parsed.error.issues[0]?.path[0];
      setFieldError(first === 'consent' ? 'consent' : 'email');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      await subscribeNewsletter(parsed.data);
      setResult({ tone: 'success', message: t('success') });
      setEmail('');
      setConsent(false);
    } catch (error) {
      setResult({ tone: 'error', message: commonApiErrorMessage(error, tErrors) });
    } finally {
      setBusy(false);
      focusSoon(resultRef);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className={cn('flex flex-col gap-4', className)}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold">
          {t('emailLabel')}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id={inputId}
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            placeholder={t('placeholder')}
            aria-invalid={fieldError === 'email' ? true : undefined}
            aria-describedby={fieldError === 'email' ? errorId : undefined}
            onChange={(event) => setEmail(event.target.value)}
            className={cn(
              'min-h-12 w-full flex-1 rounded-full border bg-surface px-5 text-base text-fg placeholder:text-fg-subtle',
              'transition-colors hover:border-fg-muted focus-visible:border-accent',
              fieldError === 'email' ? 'border-danger' : 'border-field',
            )}
          />
          <SubmitButton busy={busy} busyLabel={t('sending')} size="lg" className="shrink-0">
            {t('submit')}
          </SubmitButton>
        </div>
        {fieldError === 'email' ? (
          <p id={errorId} className="text-sm text-danger">
            {t('emailInvalid')}
          </p>
        ) : null}
      </div>
      <Checkbox
        checked={consent}
        onChange={(event) => setConsent(event.target.checked)}
        error={fieldError === 'consent' ? t('consentRequired') : undefined}
        label={
          <span className="text-sm text-fg-muted">
            {t.rich('consent', {
              privacy: (chunks) => (
                <Link href="/privacy" className="text-accent underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </span>
        }
      />
      <div aria-live="polite">
        {result ? (
          <FormAlert tone={result.tone} ref={resultRef}>
            <p>{result.message}</p>
          </FormAlert>
        ) : null}
      </div>
    </form>
  );
}

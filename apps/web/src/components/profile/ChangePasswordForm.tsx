'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, type ChangePasswordInput } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type FieldError, useForm } from 'react-hook-form';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordField } from '@/components/ui/PasswordField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ApiClientError, changePassword } from '@/lib/api';
import { commonApiErrorMessage, focusSoon, validationKey } from '@/lib/forms';

export function ChangePasswordForm() {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const errorFor = (field: keyof ChangePasswordInput) => {
    const error = errors[field] as FieldError | undefined;
    if (!error) return undefined;
    if (error.type === 'server' && error.message) return error.message;
    return t(`validation.${validationKey(field, error, 'new')}`);
  };

  const onSubmit = async (values: ChangePasswordInput) => {
    setResult(null);
    try {
      await changePassword(values);
      reset();
      setResult({ tone: 'success', message: t('profile.password.done') });
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'INVALID_CREDENTIALS') {
        setError('currentPassword', {
          type: 'server',
          message: t('profile.password.wrongCurrent'),
        });
        return;
      }
      setResult({ tone: 'error', message: commonApiErrorMessage(error, tErrors) });
      focusSoon(alertRef);
    }
  };

  return (
    <form
      noValidate
      aria-labelledby="password-title"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-6"
    >
      <PasswordField
        label={t('profile.password.current')}
        autoComplete="current-password"
        maxLength={128}
        error={errorFor('currentPassword')}
        {...register('currentPassword')}
      />
      <PasswordField
        label={t('profile.password.new')}
        hint={t('fields.passwordHint')}
        autoComplete="new-password"
        maxLength={128}
        error={errorFor('newPassword')}
        {...register('newPassword')}
      />
      <div className="flex flex-col items-start gap-4">
        <SubmitButton
          busy={isSubmitting}
          busyLabel={t('profile.password.submitting')}
          variant="secondary"
          size="md"
        >
          {t('profile.password.submit')}
        </SubmitButton>
        <div aria-live="polite">
          {result ? (
            <FormAlert tone={result.tone} ref={alertRef}>
              <p>{result.message}</p>
            </FormAlert>
          ) : null}
        </div>
      </div>
    </form>
  );
}

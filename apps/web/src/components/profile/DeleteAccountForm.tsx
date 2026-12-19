'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { deleteAccountSchema, type DeleteAccountInput } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordField } from '@/components/ui/PasswordField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useRouter } from '@/i18n/navigation';
import { ApiClientError, deleteAccount } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/** Two steps: reveal the form, then confirm with the password. */
export function DeleteAccountForm() {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const { setUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DeleteAccountInput>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '' },
  });

  const onSubmit = async (values: DeleteAccountInput) => {
    setMessage(null);
    try {
      await deleteAccount(values);
      setDeleted(true);
      setUser(null);
      router.replace('/');
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'INVALID_CREDENTIALS') {
        setError('password', { type: 'server', message: t('profile.delete.wrongPassword') });
        return;
      }
      setMessage(
        error instanceof ApiClientError && error.code === 'LAST_ADMIN'
          ? t('profile.delete.lastAdmin')
          : commonApiErrorMessage(error, tErrors),
      );
      focusSoon(alertRef);
    }
  };

  if (!open) {
    return (
      <Button
        variant="secondary"
        className="self-start hover:border-danger"
        onClick={() => {
          setOpen(true);
          requestAnimationFrame(() => firstFieldRef.current?.querySelector('input')?.focus());
        }}
      >
        {t('profile.delete.start')}
      </Button>
    );
  }

  return (
    <form
      noValidate
      aria-labelledby="delete-title"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-5"
    >
      {message ? (
        <FormAlert tone="error" ref={alertRef}>
          <p>{message}</p>
        </FormAlert>
      ) : null}
      <div ref={firstFieldRef}>
        <PasswordField
          label={t('profile.delete.confirmLabel')}
          autoComplete="current-password"
          maxLength={128}
          error={
            errors.password?.type === 'server'
              ? errors.password.message
              : errors.password
                ? t('validation.passwordRequired')
                : undefined
          }
          {...register('password')}
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <SubmitButton
          busy={isSubmitting || deleted}
          busyLabel={t('profile.delete.submitting')}
          size="md"
          variant="danger"
        >
          {t('profile.delete.submit')}
        </SubmitButton>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </form>
  );
}

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginDto, type LoginInput } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type FieldError, useForm } from 'react-hook-form';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordField } from '@/components/ui/PasswordField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextField } from '@/components/ui/TextField';
import { CONTACT_EMAIL } from '@/config/channels';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiClientError, login } from '@/lib/api';
import { commonApiErrorMessage, focusSoon, validationKey } from '@/lib/forms';
import { useAuth } from './AuthProvider';

/** `returnTo` is a same-site path validated on the server (e.g. /profile or /admin). */
export function LoginForm({ returnTo }: { returnTo?: string }) {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const { setUser } = useAuth();
  const [message, setMessage] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput, unknown, LoginDto>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { email: '', password: '' },
  });

  const errorFor = (field: 'email' | 'password') => {
    const error = errors[field] as FieldError | undefined;
    return error ? t(`validation.${validationKey(field, error, 'existing')}`) : undefined;
  };

  const onSubmit = async (values: LoginDto) => {
    setMessage(null);
    try {
      const user = await login(values);
      setUser(user);
      setRedirecting(true);
      router.replace(returnTo ?? (user.role === 'admin' ? '/admin' : '/profile'));
    } catch (error) {
      setMessage(
        error instanceof ApiClientError && error.code === 'INVALID_CREDENTIALS'
          ? t('login.invalid')
          : commonApiErrorMessage(error, tErrors),
      );
      focusSoon(alertRef);
    }
  };

  return (
    <form
      noValidate
      aria-label={t('login.formLabel')}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-6"
    >
      {message ? (
        <FormAlert tone="error" ref={alertRef}>
          <p>{message}</p>
        </FormAlert>
      ) : null}

      <TextField
        label={t('fields.email')}
        type="email"
        inputMode="email"
        autoComplete="username"
        spellCheck={false}
        maxLength={254}
        error={errorFor('email')}
        {...register('email')}
      />

      <PasswordField
        label={t('fields.password')}
        autoComplete="current-password"
        maxLength={128}
        error={errorFor('password')}
        {...register('password')}
      />

      <div className="flex flex-col items-stretch gap-4">
        <SubmitButton
          busy={isSubmitting || redirecting}
          busyLabel={t('login.submitting')}
          className="w-full"
        >
          {t('login.submit')}
        </SubmitButton>
        <p className="text-sm text-fg-muted">
          {t.rich('login.forgot', {
            address: CONTACT_EMAIL,
            email: (chunks) => (
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-accent underline decoration-1 hover:decoration-2"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
        <p className="text-sm text-fg-muted">
          {t.rich('login.noAccount', {
            link: (chunks) => (
              <Link
                href="/signup"
                className="font-semibold text-accent underline decoration-1 hover:decoration-2"
              >
                {chunks}
              </Link>
            ),
          })}
        </p>
      </div>
    </form>
  );
}

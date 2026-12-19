'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { signupSchema, type SignupDto, type SignupInput } from '@strativu/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { type FieldError, type FieldPath, useForm } from 'react-hook-form';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordField } from '@/components/ui/PasswordField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextField } from '@/components/ui/TextField';
import { Link, useRouter } from '@/i18n/navigation';
import { ApiClientError, signup } from '@/lib/api';
import { commonApiErrorMessage, focusSoon, validationKey } from '@/lib/forms';
import { clearSignupDraft, loadSignupDraft, saveSignupDraft } from '@/lib/signup-draft';
import { readUtm } from '@/lib/utm';
import { useAuth } from './AuthProvider';
import { AboutFields, FormSection, NameField } from './ProfileFields';

type FormValues = SignupInput;
const FIELD_NAMES = new Set([
  'name',
  'email',
  'password',
  'segment',
  'interests',
  'language',
  'consent',
]);
type Banner = { kind: 'duplicate' } | { kind: 'message'; message: string } | null;

export function SignupForm() {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const locale = useLocale();
  const router = useRouter();
  const { setUser } = useAuth();
  const [banner, setBanner] = useState<Banner>(null);
  const [redirecting, setRedirecting] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  /** Whether the person picked a contact language themselves (vs. the page-locale default). */
  const languageChosen = useRef(false);

  const {
    register,
    handleSubmit,
    setError,
    reset,
    subscribe,
    formState: { errors, isSubmitting, submitCount },
  } = useForm<FormValues, unknown, SignupDto>({
    resolver: zodResolver(signupSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', interests: [], language: locale },
  });

  // Restore unsent input after a language switch (/az/signup ↔ /en/signup remounts this form).
  useEffect(() => {
    const draft = loadSignupDraft();
    if (!draft) return;
    languageChosen.current = draft.languageChosen === true;
    reset({
      name: draft.name ?? '',
      email: draft.email ?? '',
      password: '',
      segment: draft.segment,
      interests: draft.interests ?? [],
      language: languageChosen.current && draft.language ? draft.language : locale,
    });
  }, [reset, locale]);

  // Keep the draft up to date (never the password, never consent).
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ values, name }) => {
          // `name` is set only for user edits (not for reset), so this marks an explicit choice.
          if (name === 'language') languageChosen.current = true;
          saveSignupDraft({
            name: values.name,
            email: values.email,
            // An unselected radio group reports null; store it as "not chosen".
            segment: values.segment ?? undefined,
            interests: Array.isArray(values.interests) ? values.interests : [],
            language: values.language,
            languageChosen: languageChosen.current,
          });
        },
      }),
    [subscribe],
  );

  const errorFor = (field: FieldPath<FormValues>) => {
    const error = errors[field as keyof typeof errors] as FieldError | undefined;
    if (!error) return undefined;
    if (error.type === 'server' && error.message) return error.message;
    return t(`validation.${validationKey(field, error, 'new')}`);
  };

  const showBanner = (state: Banner) => {
    setBanner(state);
    focusSoon(bannerRef);
  };

  const onSubmit = async (values: SignupDto) => {
    setBanner(null);
    try {
      const user = await signup({ ...values, ...readUtm(window.location.search) });
      clearSignupDraft();
      setUser(user);
      // Keep the button busy until navigation finishes, so it can't be submitted twice.
      setRedirecting(true);
      router.push('/welcome');
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'MEMBER_EMAIL_EXISTS') {
        setError('email', { type: 'server', message: t('signup.duplicateField') });
        showBanner({ kind: 'duplicate' });
        return;
      }
      if (error instanceof ApiClientError && error.code === 'VALIDATION_FAILED') {
        for (const fieldError of error.fieldErrors) {
          const [field] = fieldError.path.split('.');
          if (field && FIELD_NAMES.has(field)) {
            setError(field as FieldPath<FormValues>, { type: fieldError.code });
          }
        }
      }
      showBanner({ kind: 'message', message: commonApiErrorMessage(error, tErrors) });
    }
  };

  const busy = isSubmitting || redirecting;
  const hasClientErrors = submitCount > 0 && Object.keys(errors).length > 0 && !banner;

  return (
    <form
      noValidate
      aria-label={t('signup.formLabel')}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-8"
    >
      {banner ? (
        <FormAlert tone="error" ref={bannerRef}>
          {banner.kind === 'duplicate' ? (
            <>
              <p className="font-semibold">{t('signup.duplicateTitle')}</p>
              <p className="text-fg-muted">{t('signup.duplicateBody')}</p>
              <Link
                href="/login"
                className="self-start font-semibold text-accent underline decoration-1 hover:decoration-2"
              >
                {t('signup.duplicateCta')}
              </Link>
            </>
          ) : (
            <p>{banner.message}</p>
          )}
        </FormAlert>
      ) : null}

      <FormSection title={t('signup.sections.account')} step={1}>
        <NameField registration={register('name')} error={errorFor('name')} />
        <TextField
          label={t('fields.email')}
          hint={t('fields.emailHint')}
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          maxLength={254}
          error={errorFor('email')}
          {...register('email')}
        />
        <PasswordField
          label={t('fields.password')}
          hint={t('fields.passwordHint')}
          autoComplete="new-password"
          maxLength={128}
          error={errorFor('password')}
          {...register('password')}
        />
      </FormSection>

      <div aria-hidden="true" className="h-px bg-line/70" />

      <FormSection title={t('signup.sections.about')} step={2}>
        <AboutFields
          registrations={{
            segment: register('segment'),
            interests: register('interests'),
            language: register('language'),
          }}
          errors={{
            segment: errorFor('segment'),
            interests: errorFor('interests'),
            language: errorFor('language'),
          }}
        />
      </FormSection>

      <div aria-hidden="true" className="h-px bg-line/70" />

      <Checkbox label={t('signup.consent')} error={errorFor('consent')} {...register('consent')} />

      <div className="flex flex-col items-stretch gap-3 sm:items-start">
        <SubmitButton busy={busy} busyLabel={t('signup.submitting')} className="w-full sm:w-auto">
          {t('signup.submit')}
        </SubmitButton>
        <p aria-live="polite" className="text-sm text-danger">
          {hasClientErrors ? t('validation.summary') : ''}
        </p>
        <p className="text-sm text-fg-muted">
          {t.rich('signup.haveAccount', {
            link: (chunks) => (
              <Link
                href="/login"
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

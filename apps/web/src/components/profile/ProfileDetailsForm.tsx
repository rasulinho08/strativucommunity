'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  updateProfileSchema,
  type SessionUser,
  type UpdateProfileDto,
  type UpdateProfileInput,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { type FieldError, useForm } from 'react-hook-form';
import { useAuth } from '@/components/auth/AuthProvider';
import { AboutFields, NameField } from '@/components/auth/ProfileFields';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useRouter } from '@/i18n/navigation';
import { updateProfile } from '@/lib/api';
import { commonApiErrorMessage, focusSoon, validationKey } from '@/lib/forms';

type Field = keyof UpdateProfileInput;

export function ProfileDetailsForm({ user }: { user: SessionUser }) {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const { setUser } = useAuth();
  const router = useRouter();
  const [result, setResult] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProfileInput, unknown, UpdateProfileDto>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onTouched',
    defaultValues: {
      name: user.name,
      segment: user.segment,
      interests: user.interests,
      language: user.language,
    },
  });

  const errorFor = (field: Field) => {
    const error = errors[field] as FieldError | undefined;
    return error ? t(`validation.${validationKey(field, error)}`) : undefined;
  };

  const onSubmit = async (values: UpdateProfileDto) => {
    setResult(null);
    try {
      const updated = await updateProfile(values);
      setUser(updated);
      reset({
        name: updated.name,
        segment: updated.segment,
        interests: updated.interests,
        language: updated.language,
      });
      setResult({ tone: 'success', message: t('common.saved') });
      // Re-render the server parts of the page (name in the page header).
      router.refresh();
    } catch (error) {
      setResult({ tone: 'error', message: commonApiErrorMessage(error, tErrors) });
      focusSoon(alertRef);
    }
  };

  return (
    <form
      noValidate
      aria-labelledby="details-title"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="flex flex-col gap-8"
    >
      <NameField registration={register('name')} error={errorFor('name')} />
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

      <div className="flex flex-col items-stretch gap-4 border-t border-line/70 pt-6 sm:flex-row sm:items-center">
        <SubmitButton
          busy={isSubmitting}
          busyLabel={t('common.saving')}
          className="w-full sm:w-auto"
        >
          {t('common.save')}
        </SubmitButton>
        {/* Keep the live region mounted so the success message is announced. */}
        <div aria-live="polite">
          {result && !isDirty ? (
            <FormAlert tone={result.tone} ref={alertRef}>
              <p>{result.message}</p>
            </FormAlert>
          ) : null}
        </div>
      </div>
    </form>
  );
}

'use client';

import { INTEREST_OPTIONS, LANGUAGES, MEMBER_SEGMENTS } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { ChoiceGroup } from '@/components/ui/ChoiceGroup';
import { TextField } from '@/components/ui/TextField';

/** Full name: shared by sign-up and the profile form. */
export function NameField({
  registration,
  error,
}: {
  registration: UseFormRegisterReturn;
  error?: string;
}) {
  const t = useTranslations('fields');
  return (
    <TextField
      label={t('name')}
      autoComplete="name"
      maxLength={100}
      error={error}
      {...registration}
    />
  );
}

/** Background, interests and contact language: shared by sign-up and the profile form. */
export function AboutFields({
  registrations,
  errors,
}: {
  registrations: {
    segment: UseFormRegisterReturn;
    interests: UseFormRegisterReturn;
    language: UseFormRegisterReturn;
  };
  errors: Partial<Record<'segment' | 'interests' | 'language', string>>;
}) {
  const t = useTranslations();
  return (
    <>
      <ChoiceGroup
        type="radio"
        legend={t('fields.segment')}
        error={errors.segment}
        options={MEMBER_SEGMENTS.map((value) => ({
          value,
          label: t(`options.segments.${value}`),
        }))}
        registration={registrations.segment}
      />
      <ChoiceGroup
        type="checkbox"
        legend={t('fields.interests')}
        hint={t('fields.interestsHint')}
        optionalLabel={t('common.optional')}
        error={errors.interests}
        options={INTEREST_OPTIONS.map((value) => ({
          value,
          label: t(`options.interests.${value}`),
        }))}
        registration={registrations.interests}
      />
      <ChoiceGroup
        type="radio"
        legend={t('fields.language')}
        hint={t('fields.languageHint')}
        error={errors.language}
        options={LANGUAGES.map((value) => ({
          value,
          // Language names are written in their own language (endonyms).
          label: value === 'az' ? 'Azərbaycanca' : 'English',
          lang: value,
        }))}
        registration={registrations.language}
      />
    </>
  );
}

/**
 * A titled group of fields inside a long form. Numbered only when the form is a real
 * sequence (sign-up: 1 Account, 2 About you).
 */
export function FormSection({
  title,
  step,
  children,
}: {
  title: string;
  step?: number;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="flex items-center gap-3 text-lg font-semibold">
        {step ? (
          <span
            aria-hidden="true"
            className="inline-flex size-[1.75em] shrink-0 items-center justify-center rounded-full border border-accent/50 bg-accent/10 text-sm text-accent"
          >
            {step}
          </span>
        ) : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

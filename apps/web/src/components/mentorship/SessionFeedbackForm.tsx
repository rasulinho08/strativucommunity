'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { ApiClientError, sendSessionFeedback } from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

export function SessionFeedbackForm({
  mentorHandle,
  mentorName,
}: {
  mentorHandle: string;
  mentorName: string;
}) {
  const t = useTranslations('mentorship.feedback');
  const tErrors = useTranslations('errors');
  const { state } = useAuth();
  const [rating, setRating] = useState(0);
  const [recommend, setRecommend] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const signedIn = state.status === 'signed-in';

  if (done) {
    return (
      <FormAlert tone="success" ref={ref}>
        <p className="font-semibold">{t('thanks')}</p>
        <p>{t('thanksBody', { name: mentorName })}</p>
      </FormAlert>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!rating) {
          setError(t('ratingRequired'));
          focusSoon(ref);
          return;
        }
        setBusy(true);
        setError(null);
        try {
          await sendSessionFeedback({
            mentorHandle,
            rating,
            recommend,
            comment,
            name,
            email: email || null,
          });
          setDone(true);
        } catch (caught) {
          setError(
            caught instanceof ApiClientError && caught.code === 'VALIDATION_FAILED'
              ? t('invalid')
              : commonApiErrorMessage(caught, tErrors),
          );
        } finally {
          setBusy(false);
          focusSoon(ref);
        }
      }}
      className="flex flex-col gap-6"
    >
      {error ? (
        <FormAlert tone="error" ref={ref}>
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">{t('ratingQuestion', { name: mentorName })}</legend>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'flex size-12 items-center justify-center rounded-full border text-lg font-semibold transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent',
                  n <= rating
                    ? 'border-star bg-star/15 text-fg'
                    : 'border-line-strong text-fg-muted hover:border-star',
                )}
              >
                {n}
                <span className="sr-only"> / 5</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-sm text-fg-subtle">{t('ratingScale')}</p>
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 font-semibold">{t('recommendQuestion')}</legend>
        <div className="flex gap-2">
          {[
            { v: true, label: t('yes') },
            { v: false, label: t('no') },
          ].map((o) => (
            <label key={String(o.v)} className="cursor-pointer">
              <input
                type="radio"
                name="recommend"
                checked={recommend === o.v}
                onChange={() => setRecommend(o.v)}
                className="peer sr-only"
              />
              <span className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {o.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextAreaField
        label={t('comment')}
        hint={t('commentHint')}
        value={comment}
        rows={5}
        maxLength={2000}
        onChange={(e) => setComment(e.target.value)}
      />
      {!signedIn ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t('name')}
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label={t('email')}
            hint={t('emailHint')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      ) : null}
      <SubmitButton busy={busy} busyLabel={t('sending')} className="self-start">
        {t('submit')}
      </SubmitButton>
    </form>
  );
}

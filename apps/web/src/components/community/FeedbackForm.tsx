'use client';

import type { FeedbackKind } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { useRouter } from '@/i18n/navigation';
import { ApiClientError, sendFeedback } from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

const QUICK_TAGS: Record<FeedbackKind, string[]> = {
  event: ['content', 'speakers', 'networking', 'organisation', 'venue'],
  mentor: ['clear', 'practical', 'motivating', 'well_prepared'],
  mentee: ['prepared', 'engaged', 'clear_goals'],
  platform: ['events', 'mentors', 'blog', 'people'],
};

/** 1–5 stars (radio group), quick tags, optional comment; NPS for platform feedback. */
export function FeedbackForm({
  kind,
  targetId,
  compact = false,
}: {
  kind: FeedbackKind;
  targetId?: string;
  compact?: boolean;
}) {
  const t = useTranslations('feedback');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const name = useId();
  const [rating, setRating] = useState(0);
  const [nps, setNps] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  if (done) {
    return (
      <FormAlert tone="success">
        <p className="font-semibold">{t('thanks')}</p>
        <p className="text-fg-muted">{t('thanksBody')}</p>
      </FormAlert>
    );
  }

  const submit = async () => {
    if (!rating) {
      setError(t('ratingRequired'));
      focusSoon(ref);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await sendFeedback({
        kind,
        targetId,
        rating,
        nps: nps ?? undefined,
        comment,
        tags,
        anonymous,
      });
      setDone(true);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError && caught.code === 'FEEDBACK_EXISTS'
          ? t('exists')
          : caught instanceof ApiClientError && caught.code === 'FEEDBACK_NOT_ALLOWED'
            ? t('notAllowed')
            : commonApiErrorMessage(caught, tErrors),
      );
      focusSoon(ref);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex flex-col gap-5"
    >
      {error ? (
        <FormAlert tone="error" ref={ref}>
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{t(`question.${kind}`)}</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer">
              <input
                type="radio"
                name={name}
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                className="peer sr-only"
              />
              <span className="sr-only">{t('stars', { count: n })}</span>
              <svg
                viewBox="0 0 20 20"
                aria-hidden="true"
                className={cn(
                  'size-9 rounded-md p-1 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-accent',
                  n <= rating ? 'text-star' : 'text-line-strong hover:text-fg-subtle',
                )}
              >
                <path
                  fill="currentColor"
                  d="M10 1.8l2.5 5.1 5.6.8-4 4 .9 5.6L10 14.6l-5 2.7.9-5.6-4-4 5.6-.8z"
                />
              </svg>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === 'platform' ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{t('npsQuestion')}</legend>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: 11 }, (_, n) => (
              <label key={n}>
                <input
                  type="radio"
                  name={`${name}-nps`}
                  value={n}
                  checked={nps === n}
                  onChange={() => setNps(n)}
                  className="peer sr-only"
                />
                <span className="flex size-9 cursor-pointer items-center justify-center rounded-control border border-field text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  {n}
                </span>
              </label>
            ))}
          </div>
          <p className="flex justify-between text-xs text-fg-subtle">
            <span>{t('npsLow')}</span>
            <span>{t('npsHigh')}</span>
          </p>
        </fieldset>
      ) : null}

      {compact ? null : (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{t('tagsLabel')}</legend>
          <div className="flex flex-wrap gap-2">
            {QUICK_TAGS[kind].map((tag) => {
              const on = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTags(on ? tags.filter((x) => x !== tag) : [...tags, tag])}
                  className={cn(
                    'min-h-9 rounded-full border px-3 text-sm transition-colors',
                    on
                      ? 'border-primary bg-primary-soft text-accent'
                      : 'border-line-strong text-fg-muted hover:text-fg',
                  )}
                >
                  {t(`tags.${tag}` as 'tags.content')}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <TextAreaField
        label={t('comment')}
        optionalLabel={t('optional')}
        value={comment}
        maxLength={1500}
        rows={compact ? 2 : 3}
        onChange={(e) => setComment(e.target.value)}
      />
      <Checkbox
        checked={anonymous}
        onChange={(e) => setAnonymous(e.target.checked)}
        label={<span className="text-sm text-fg-muted">{t('anonymous')}</span>}
      />
      <SubmitButton busy={busy} busyLabel={t('sending')} size="md" className="self-start">
        {t('submit')}
      </SubmitButton>
    </form>
  );
}

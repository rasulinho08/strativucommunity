'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Markdown } from '@/components/blog/Markdown';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { ApiClientError, submitPost } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/** Members write in Markdown; admins review before it goes live. */
export function PostSubmitForm({ locale }: { locale: 'az' | 'en' }) {
  const t = useTranslations('blogSubmit');
  const tErrors = useTranslations('errors');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [cover, setCover] = useState('');
  const [language, setLanguage] = useState<'az' | 'en'>(locale);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  if (alert?.tone === 'success') {
    return (
      <FormAlert tone="success" ref={ref}>
        <p className="font-semibold">{t('sentTitle')}</p>
        <p>{alert.message}</p>
      </FormAlert>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setAlert(null);
        try {
          await submitPost({
            title,
            excerpt,
            content,
            coverImageUrl: cover || undefined,
            language,
          });
          setAlert({ tone: 'success', message: t('sentBody') });
        } catch (caught) {
          setAlert({
            tone: 'error',
            message:
              caught instanceof ApiClientError && caught.code === 'VALIDATION_FAILED'
                ? t('invalid')
                : commonApiErrorMessage(caught, tErrors),
          });
        } finally {
          setBusy(false);
          focusSoon(ref);
        }
      }}
      className="flex flex-col gap-5"
    >
      {alert ? (
        <FormAlert tone="error" ref={ref}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}
      <TextField
        label={t('titleLabel')}
        value={title}
        minLength={5}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <TextAreaField
        label={t('excerpt')}
        hint={t('excerptHint')}
        value={excerpt}
        rows={2}
        maxLength={300}
        onChange={(e) => setExcerpt(e.target.value)}
      />
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="min-h-9 rounded-full px-3 text-sm text-accent hover:bg-surface-2"
            aria-pressed={preview}
          >
            {preview ? t('edit') : t('showPreview')}
          </button>
        </div>
        {preview ? (
          <div
            role="region"
            aria-label={t('preview')}
            className="min-h-64 rounded-control border border-line p-5"
          >
            <Markdown>{content || t('emptyPreview')}</Markdown>
          </div>
        ) : (
          <TextAreaField
            label={t('content')}
            hint={t('contentHint', { count: content.trim().length })}
            value={content}
            rows={16}
            minLength={200}
            onChange={(e) => setContent(e.target.value)}
            required
            className="[&_textarea]:font-mono [&_textarea]:text-sm"
          />
        )}
      </div>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TextField
          label={t('cover')}
          type="url"
          placeholder="https://"
          value={cover}
          onChange={(e) => setCover(e.target.value)}
        />
        <SelectField
          label={t('language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value as 'az' | 'en')}
          options={[
            { value: 'az', label: 'Azərbaycanca' },
            { value: 'en', label: 'English' },
          ]}
        />
      </div>
      <SubmitButton busy={busy} busyLabel={t('sending')} className="self-start">
        {t('submit')}
      </SubmitButton>
    </form>
  );
}

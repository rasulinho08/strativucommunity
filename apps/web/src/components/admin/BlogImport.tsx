'use client';

import { LANGUAGES, type Language } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { Panel } from '@/components/ui/Panel';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import { adminImportLink, adminImportMedium, ApiClientError } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

type Result = { tone: 'success' | 'error'; message: string } | null;

function useImportMessage() {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  return (error: unknown) => {
    if (error instanceof ApiClientError) {
      if (error.code === 'BLOG_ALREADY_IMPORTED') return t('admin.blog.errors.alreadyImported');
      // The API explains what went wrong (bad link, LinkedIn blocked the preview, …) in English
      // for admins; show it instead of a generic message.
      if (error.code === 'BLOG_IMPORT_FAILED') {
        return t('admin.blog.errors.importFailed', { reason: error.message });
      }
    }
    return commonApiErrorMessage(error, tErrors);
  };
}

/** Import from Medium (RSS) and add LinkedIn posts as link cards. */
export function BlogImport({ defaultLanguage }: { defaultLanguage: Language }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <MediumImport defaultLanguage={defaultLanguage} />
      <LinkedInImport defaultLanguage={defaultLanguage} />
    </div>
  );
}

function MediumImport({ defaultLanguage }: { defaultLanguage: Language }) {
  const t = useTranslations('admin.blog.import');
  const tAll = useTranslations();
  const router = useRouter();
  const errorMessage = useImportMessage();
  const [source, setSource] = useState('');
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [publish, setPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const imported = await adminImportMedium({ source, language, publish });
      setResult({
        tone: 'success',
        message: t('mediumDone', { created: imported.created, skipped: imported.skipped }),
      });
      router.refresh();
    } catch (error) {
      setResult({ tone: 'error', message: errorMessage(error) });
    } finally {
      setBusy(false);
      focusSoon(resultRef);
    }
  };

  return (
    <Panel aria-labelledby="import-medium-title">
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 id="import-medium-title" className="text-heading font-semibold">
            {t('mediumTitle')}
          </h2>
          <p className="text-sm text-fg-muted">{t('mediumLead')}</p>
        </div>
        <TextField
          label={t('mediumSource')}
          hint={t('mediumSourceHint')}
          value={source}
          required
          autoCapitalize="none"
          spellCheck={false}
          placeholder="@username"
          onChange={(event) => setSource(event.target.value)}
        />
        <SelectField
          label={t('language')}
          value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}
          options={LANGUAGES.map((value) => ({ value, label: tAll(`blog.languages.${value}`) }))}
        />
        <Checkbox
          label={t('publishNow')}
          checked={publish}
          onChange={(event) => setPublish(event.target.checked)}
        />
        <SubmitButton busy={busy} busyLabel={t('importing')} size="md" className="self-start">
          {t('mediumSubmit')}
        </SubmitButton>
        <div aria-live="polite">
          {result ? (
            <FormAlert tone={result.tone} ref={resultRef}>
              <p>{result.message}</p>
            </FormAlert>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}

function LinkedInImport({ defaultLanguage }: { defaultLanguage: Language }) {
  const t = useTranslations('admin.blog.import');
  const tAll = useTranslations();
  const router = useRouter();
  const errorMessage = useImportMessage();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [publish, setPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const post = await adminImportLink({
        url,
        language,
        publish,
        ...(title ? { title } : {}),
        ...(excerpt ? { excerpt } : {}),
        ...(coverImageUrl ? { coverImageUrl } : {}),
      });
      setResult({ tone: 'success', message: t('linkedinDone', { title: post.title }) });
      setUrl('');
      setTitle('');
      setExcerpt('');
      setCoverImageUrl('');
      router.refresh();
    } catch (error) {
      setResult({ tone: 'error', message: errorMessage(error) });
    } finally {
      setBusy(false);
      focusSoon(resultRef);
    }
  };

  return (
    <Panel aria-labelledby="import-linkedin-title">
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 id="import-linkedin-title" className="text-heading font-semibold">
            {t('linkedinTitle')}
          </h2>
          <p className="text-sm text-fg-muted">{t('linkedinLead')}</p>
        </div>
        <TextField
          label={t('linkedinUrl')}
          type="url"
          inputMode="url"
          value={url}
          required
          placeholder="https://www.linkedin.com/posts/…"
          onChange={(event) => setUrl(event.target.value)}
        />
        <TextField
          label={t('titleOverride')}
          optionalLabel={tAll('common.optional')}
          hint={t('titleOverrideHint')}
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextField
          label={t('excerptOverride')}
          optionalLabel={tAll('common.optional')}
          value={excerpt}
          maxLength={500}
          onChange={(event) => setExcerpt(event.target.value)}
        />
        <TextField
          label={t('coverOverride')}
          optionalLabel={tAll('common.optional')}
          type="url"
          inputMode="url"
          value={coverImageUrl}
          onChange={(event) => setCoverImageUrl(event.target.value)}
        />
        <SelectField
          label={t('language')}
          value={language}
          onChange={(event) => setLanguage(event.target.value as Language)}
          options={LANGUAGES.map((value) => ({ value, label: tAll(`blog.languages.${value}`) }))}
        />
        <Checkbox
          label={t('publishNow')}
          checked={publish}
          onChange={(event) => setPublish(event.target.checked)}
        />
        <SubmitButton busy={busy} busyLabel={t('importing')} size="md" className="self-start">
          {t('linkedinSubmit')}
        </SubmitButton>
        <div aria-live="polite">
          {result ? (
            <FormAlert tone={result.tone} ref={resultRef}>
              <p>{result.message}</p>
            </FormAlert>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}

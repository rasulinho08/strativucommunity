'use client';

import {
  BLOG_STATUSES,
  LANGUAGES,
  type AdminBlogPost,
  type BlogSource,
  type BlogStatus,
  type Language,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import {
  adminCreateBlogPost,
  adminDeleteBlogPost,
  adminUpdateBlogPost,
  ApiClientError,
} from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

interface Props {
  /** Present when editing; absent for a new post. */
  post?: AdminBlogPost;
  defaultAuthor: string;
  defaultLanguage: Language;
}

type FieldErrors = Partial<
  Record<
    'title' | 'slug' | 'content' | 'coverImageUrl' | 'externalUrl' | 'authorName' | 'excerpt',
    true
  >
>;

/** Write or edit a post (Markdown), publish it, or delete it. */
export function BlogPostForm({ post, defaultAuthor, defaultLanguage }: Props) {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const source: BlogSource = post?.source ?? 'native';
  const isNative = source === 'native';

  const [title, setTitle] = useState(post?.title ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [language, setLanguage] = useState<Language>(post?.language ?? defaultLanguage);
  const [authorName, setAuthorName] = useState(post?.authorName ?? defaultAuthor);
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [coverImageUrl, setCoverImageUrl] = useState(post?.coverImageUrl ?? '');
  const [externalUrl, setExternalUrl] = useState(post?.externalUrl ?? '');
  const [status, setStatus] = useState<BlogStatus>(post?.status ?? 'draft');

  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const alertRef = useRef<HTMLDivElement>(null);

  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteErrorRef = useRef<HTMLDivElement>(null);

  const fieldError = (name: keyof FieldErrors) =>
    fieldErrors[name] ? t('admin.blog.form.fieldInvalid') : undefined;

  const showError = (error: unknown) => {
    const errors: FieldErrors = {};
    let message = commonApiErrorMessage(error, tErrors);
    if (error instanceof ApiClientError) {
      if (error.code === 'BLOG_SLUG_EXISTS') {
        errors.slug = true;
        message = t('admin.blog.errors.slugExists');
      } else if (error.code === 'BLOG_ALREADY_IMPORTED') {
        errors.externalUrl = true;
        message = t('admin.blog.errors.alreadyImported');
      } else if (error.code === 'VALIDATION_FAILED') {
        for (const item of error.fieldErrors) {
          const [field] = item.path.split('.');
          if (field && field in FIELD_LOOKUP) errors[field as keyof FieldErrors] = true;
        }
      }
    }
    setFieldErrors(errors);
    setAlert({ tone: 'error', message });
    focusSoon(alertRef);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setAlert(null);
    setFieldErrors({});
    try {
      if (post) {
        const updated = await adminUpdateBlogPost(post.id, {
          title,
          slug,
          excerpt,
          ...(isNative ? { content } : {}),
          coverImageUrl,
          language,
          authorName,
          status,
          ...(isNative ? {} : { externalUrl }),
        });
        setSlug(updated.slug);
        setAlert({ tone: 'success', message: t('admin.blog.form.saved') });
        router.refresh();
      } else {
        const created = await adminCreateBlogPost({
          title,
          slug,
          excerpt,
          content,
          coverImageUrl,
          language,
          authorName,
          status,
          source: 'native',
        });
        router.replace(`/admin/blog/${created.id}`);
      }
    } catch (error) {
      showError(error);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!post) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await adminDeleteBlogPost(post.id);
      router.replace('/admin/blog');
    } catch (error) {
      setDeleting(false);
      setDeleteError(commonApiErrorMessage(error, tErrors));
      focusSoon(deleteErrorRef);
    }
  };

  return (
    <div className="flex flex-col gap-10">
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        aria-label={t(post ? 'admin.blog.form.editTitle' : 'admin.blog.form.createTitle')}
        className="flex flex-col gap-6"
      >
        {alert ? (
          <FormAlert tone={alert.tone} ref={alertRef}>
            <p>{alert.message}</p>
          </FormAlert>
        ) : null}

        <TextField
          label={t('admin.blog.form.title')}
          value={title}
          maxLength={200}
          required
          onChange={(event) => setTitle(event.target.value)}
          error={fieldError('title')}
        />
        <TextField
          label={t('admin.blog.form.slug')}
          optionalLabel={t('common.optional')}
          hint={t('admin.blog.form.slugHint')}
          value={slug}
          maxLength={120}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => setSlug(event.target.value)}
          error={fieldError('slug')}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <SelectField
            label={t('admin.blog.form.language')}
            value={language}
            onChange={(event) => setLanguage(event.target.value as Language)}
            options={LANGUAGES.map((value) => ({ value, label: t(`blog.languages.${value}`) }))}
          />
          <TextField
            label={t('admin.blog.form.author')}
            value={authorName}
            maxLength={100}
            required
            onChange={(event) => setAuthorName(event.target.value)}
            error={fieldError('authorName')}
          />
        </div>
        <TextAreaField
          label={t('admin.blog.form.excerpt')}
          optionalLabel={t('common.optional')}
          hint={t('admin.blog.form.excerptHint')}
          value={excerpt}
          maxLength={500}
          rows={3}
          onChange={(event) => setExcerpt(event.target.value)}
          error={fieldError('excerpt')}
        />
        {isNative ? (
          <TextAreaField
            label={t('admin.blog.form.content')}
            hint={t('admin.blog.form.contentHint')}
            value={content}
            rows={18}
            required
            spellCheck
            className="[&_textarea]:font-mono [&_textarea]:text-sm"
            onChange={(event) => setContent(event.target.value)}
            error={fieldError('content')}
          />
        ) : (
          <TextField
            label={t('admin.blog.form.externalUrl', { source: t(`blog.sources.${source}`) })}
            type="url"
            inputMode="url"
            value={externalUrl}
            onChange={(event) => setExternalUrl(event.target.value)}
            error={fieldError('externalUrl')}
          />
        )}
        <TextField
          label={t('admin.blog.form.cover')}
          optionalLabel={t('common.optional')}
          hint={t('admin.blog.form.coverHint')}
          type="url"
          inputMode="url"
          value={coverImageUrl}
          onChange={(event) => setCoverImageUrl(event.target.value)}
          error={fieldError('coverImageUrl')}
        />
        <SelectField
          label={t('admin.blog.form.status')}
          value={status}
          onChange={(event) => setStatus(event.target.value as BlogStatus)}
          options={BLOG_STATUSES.map((value) => ({
            value,
            label: t(`admin.blog.statuses.${value}`),
          }))}
        />

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton busy={saving} busyLabel={t('common.saving')} size="md">
            {post ? t('common.save') : t('admin.blog.form.create')}
          </SubmitButton>
          {post && post.status === 'published' ? (
            <a
              href={`/${language}/blog/${post.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-accent underline underline-offset-4"
            >
              {t('admin.blog.form.view')}
              <span className="sr-only"> {t('common.opensInNewTab')}</span>
            </a>
          ) : null}
        </div>
      </form>

      {post ? (
        <section
          aria-labelledby="delete-post-title"
          className="flex flex-col gap-4 border-t border-line/60 pt-8"
        >
          <h2 id="delete-post-title" className="text-heading font-semibold">
            {t('admin.blog.form.deleteTitle')}
          </h2>
          <p className="text-sm text-fg-muted">
            {t('admin.blog.form.deleteBody', { title: post.title })}
          </p>
          {deleteError ? (
            <FormAlert tone="error" ref={deleteErrorRef}>
              <p>{deleteError}</p>
            </FormAlert>
          ) : null}
          {confirming ? (
            <div className="flex flex-wrap gap-3">
              <Button
                variant="danger"
                disabled={deleting}
                aria-disabled={deleting}
                onClick={() => void remove()}
              >
                {deleting ? t('admin.blog.form.deleting') : t('admin.blog.form.deleteConfirm')}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {t('common.cancel')}
              </Button>
            </div>
          ) : (
            <Button
              variant="secondary"
              className="self-start hover:border-danger"
              onClick={() => setConfirming(true)}
            >
              {t('admin.blog.form.deleteStart')}
            </Button>
          )}
        </section>
      ) : null}
    </div>
  );
}

const FIELD_LOOKUP: Record<keyof FieldErrors, true> = {
  title: true,
  slug: true,
  content: true,
  coverImageUrl: true,
  externalUrl: true,
  authorName: true,
  excerpt: true,
};

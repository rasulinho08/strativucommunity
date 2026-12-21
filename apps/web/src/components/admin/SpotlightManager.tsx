'use client';

import {
  MAX_MEDIA_BYTES,
  MAX_SPOTLIGHT_EXTRA_IMAGES,
  MEDIA_MIME_TYPES,
  SPOTLIGHT_TONES,
  type AdminSpotlightItem,
  type SpotlightInput,
  type SpotlightTone,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import {
  adminCreateSpotlight,
  adminDeleteSpotlight,
  adminUpdateSpotlight,
  adminUploadMedia,
  ApiClientError,
} from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

type Draft = {
  kickerAz: string;
  kickerEn: string;
  titleAz: string;
  titleEn: string;
  bodyAz: string;
  bodyEn: string;
  ctaAz: string;
  ctaEn: string;
  href: string;
  mediaId: string | null;
  mediaUrl: string | null;
  /** More uploaded images that turn with the main one on the home page. */
  extras: { id: string; url: string }[];
  imageUrl: string;
  tone: SpotlightTone;
  startsAt: string;
  endsAt: string;
  active: boolean;
  sortOrder: string;
};

const EMPTY: Draft = {
  kickerAz: '',
  kickerEn: '',
  titleAz: '',
  titleEn: '',
  bodyAz: '',
  bodyEn: '',
  ctaAz: '',
  ctaEn: '',
  href: '',
  mediaId: null,
  mediaUrl: null,
  extras: [],
  imageUrl: '',
  tone: 'blue',
  startsAt: '',
  endsAt: '',
  active: true,
  sortOrder: '0',
};

// Baku is UTC+4 all year (no DST), so datetime-local values are read and written as +04:00.
const BAKU_MS = 4 * 3_600_000;
const toLocal = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + BAKU_MS).toISOString().slice(0, 16) : '';
const fromLocal = (v: string) => (v ? `${v}:00+04:00` : null);

const toDraft = (item: AdminSpotlightItem): Draft => ({
  kickerAz: item.kicker.az,
  kickerEn: item.kicker.en,
  titleAz: item.title.az,
  titleEn: item.title.en,
  bodyAz: item.body.az,
  bodyEn: item.body.en,
  ctaAz: item.cta.az,
  ctaEn: item.cta.en,
  href: item.href,
  mediaId: item.mediaId,
  mediaUrl: item.mediaId ? item.image : null,
  extras: (item.extraMediaIds ?? []).map((id) => ({ id, url: `/api/v1/media/${id}` })),
  imageUrl: item.imageUrl,
  tone: item.tone,
  startsAt: toLocal(item.startsAt),
  endsAt: toLocal(item.endsAt),
  active: item.active,
  sortOrder: String(item.sortOrder),
});

const toInput = (d: Draft): SpotlightInput => ({
  kickerAz: d.kickerAz,
  kickerEn: d.kickerEn,
  titleAz: d.titleAz,
  titleEn: d.titleEn,
  bodyAz: d.bodyAz,
  bodyEn: d.bodyEn,
  ctaAz: d.ctaAz,
  ctaEn: d.ctaEn,
  href: d.href,
  mediaId: d.mediaId,
  extraMediaIds: d.extras.map((x) => x.id),
  imageUrl: d.imageUrl,
  tone: d.tone,
  startsAt: fromLocal(d.startsAt),
  endsAt: fromLocal(d.endsAt),
  active: d.active,
  sortOrder: Number(d.sortOrder) || 0,
});

const SWATCH: Record<SpotlightTone, string> = {
  blue: 'bg-tone-blue',
  violet: 'bg-tone-violet',
  amber: 'bg-tone-amber',
  rose: 'bg-tone-rose',
  emerald: 'bg-tone-emerald',
};

const status = (item: AdminSpotlightItem) =>
  item.live
    ? 'live'
    : item.active && item.startsAt && new Date(item.startsAt) > new Date()
      ? 'scheduled'
      : 'hidden';

export function SpotlightManager({ initial }: { initial: AdminSpotlightItem[] }) {
  const t = useTranslations('admin.spotlight');
  const tErrors = useTranslations('errors');
  const tHome = useTranslations('admin.spotlight');
  const [rows, setRows] = useState(initial);
  const [editing, setEditing] = useState<string | 'new' | null>(initial.length ? null : 'new');
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const extraRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((x) => ({ ...x, [k]: v }));
  const fail = (message: string) => {
    setAlert({ tone: 'error', message });
    focusSoon(alertRef);
  };

  const open = (target: AdminSpotlightItem | 'new') => {
    setAlert(null);
    if (target === 'new') {
      setDraft(EMPTY);
      setEditing('new');
    } else {
      setDraft(toDraft(target));
      setEditing(target.id);
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!(MEDIA_MIME_TYPES as readonly string[]).includes(file.type)) return fail(t('imageType'));
    if (file.size > MAX_MEDIA_BYTES) return fail(t('imageTooLarge'));
    setUploading(true);
    setAlert(null);
    try {
      const asset = await adminUploadMedia(file);
      setDraft((x) => ({ ...x, mediaId: asset.id, mediaUrl: asset.url }));
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'PAYLOAD_TOO_LARGE')
        fail(t('imageTooLarge'));
      else if (error instanceof ApiClientError && error.code === 'UNSUPPORTED_MEDIA_TYPE')
        fail(t('imageType'));
      else fail(commonApiErrorMessage(error, tErrors));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  /** Uploads several files one by one and appends them to the carousel images. */
  const uploadExtras = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = MAX_SPOTLIGHT_EXTRA_IMAGES - draft.extras.length;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    if (!picked.length) return fail(t('extraLimit', { max: MAX_SPOTLIGHT_EXTRA_IMAGES }));
    for (const file of picked) {
      if (!(MEDIA_MIME_TYPES as readonly string[]).includes(file.type)) return fail(t('imageType'));
      if (file.size > MAX_MEDIA_BYTES) return fail(t('imageTooLarge'));
    }
    setUploading(true);
    setAlert(null);
    try {
      for (const file of picked) {
        const asset = await adminUploadMedia(file);
        setDraft((x) => ({ ...x, extras: [...x.extras, { id: asset.id, url: asset.url }] }));
      }
      if (files.length > picked.length) fail(t('extraLimit', { max: MAX_SPOTLIGHT_EXTRA_IMAGES }));
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'PAYLOAD_TOO_LARGE')
        fail(t('imageTooLarge'));
      else if (error instanceof ApiClientError && error.code === 'UNSUPPORTED_MEDIA_TYPE')
        fail(t('imageType'));
      else fail(commonApiErrorMessage(error, tErrors));
    } finally {
      setUploading(false);
      if (extraRef.current) extraRef.current.value = '';
    }
  };

  const preview = draft.mediaUrl ?? (draft.imageUrl || null);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      {/* Poster list */}
      <section aria-label={t('title')} className="flex flex-col gap-3">
        <Button onClick={() => open('new')} className="self-start">
          + {t('new')}
        </Button>
        {rows.length === 0 ? <p className="text-sm text-fg-muted">{t('empty')}</p> : null}
        <ul className="flex flex-col gap-2">
          {rows.map((item) => {
            const s = status(item);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => open(item)}
                  aria-current={editing === item.id ? 'true' : undefined}
                  className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-2 text-left transition-colors hover:border-line-strong aria-[current=true]:border-accent"
                >
                  <span
                    className={cn(
                      'relative size-14 shrink-0 overflow-hidden rounded-lg',
                      SWATCH[item.tone],
                    )}
                  >
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt=""
                        className="size-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : null}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-sm font-semibold">{item.title.az}</span>
                    <span
                      className={cn(
                        'inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-xs',
                        s === 'live'
                          ? 'bg-success-soft text-success'
                          : 'bg-surface-3 text-fg-muted',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-1.5 rounded-full',
                          s === 'live' ? 'bg-success' : 'bg-fg-subtle',
                        )}
                      />
                      {t(s)}
                    </span>
                  </span>
                  <span className="pr-2 font-mono text-xs text-fg-subtle">#{item.sortOrder}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Editor */}
      {editing ? (
        <form
          className="flex flex-col gap-6 rounded-panel border border-line bg-surface p-6 shadow-1"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setAlert(null);
            try {
              const saved =
                editing === 'new'
                  ? await adminCreateSpotlight(toInput(draft))
                  : await adminUpdateSpotlight(editing, toInput(draft));
              setRows((list) =>
                (editing === 'new'
                  ? [...list, saved]
                  : list.map((r) => (r.id === saved.id ? saved : r))
                ).sort((a, b) => a.sortOrder - b.sortOrder),
              );
              setEditing(saved.id);
              setDraft(toDraft(saved));
              setAlert({ tone: 'success', message: t('saved') });
              focusSoon(alertRef);
            } catch (error) {
              fail(commonApiErrorMessage(error, tErrors));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div ref={alertRef} tabIndex={-1} className="outline-none">
            {alert ? <FormAlert tone={alert.tone}>{alert.message}</FormAlert> : null}
          </div>

          {/* Mini preview of the home page stage */}
          <div className="relative isolate overflow-hidden rounded-2xl border border-line bg-canvas">
            <div aria-hidden="true" className="absolute inset-0 -z-10">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt=""
                  className="size-full scale-125 object-cover opacity-50 blur-2xl"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  className={cn(
                    'absolute top-1/2 right-0 size-72 -translate-y-1/2 rounded-full opacity-40 blur-3xl',
                    SWATCH[draft.tone],
                  )}
                />
              )}
              <div className="absolute inset-0 bg-linear-to-r from-canvas via-canvas/85 to-canvas/30" />
            </div>
            <p className="absolute top-3 right-3 rounded-full bg-canvas/70 px-2 py-0.5 font-mono text-[0.7rem] text-fg-subtle uppercase">
              {t('preview')}
            </p>
            <div className="grid min-h-56 items-center gap-6 p-6 sm:grid-cols-[1fr_auto]">
              <div className="flex flex-col items-start gap-3">
                <span className="rounded-full border border-line-strong px-2.5 py-1 font-mono text-[0.7rem] tracking-widest uppercase">
                  {draft.kickerAz || tHome('previewLive')}
                </span>
                <p className="max-w-[16ch] text-2xl leading-tight font-semibold tracking-[-0.03em]">
                  {draft.titleAz || '—'}
                </p>
                {draft.bodyAz ? (
                  <p className="line-clamp-2 max-w-[44ch] text-sm text-fg-muted">{draft.bodyAz}</p>
                ) : null}
                {draft.href ? (
                  <span className="rounded-lg bg-fg px-3 py-1.5 text-sm font-semibold text-canvas">
                    {draft.ctaAz || tHome('previewCta')} →
                  </span>
                ) : null}
              </div>
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt=""
                  className="max-h-44 w-auto rounded-lg ring-1 ring-line-strong"
                  referrerPolicy="no-referrer"
                />
              ) : null}
            </div>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">{t('fields.image')}</legend>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept={MEDIA_MIME_TYPES.join(',')}
                className="sr-only"
                id="spotlight-file"
                onChange={(e) => upload(e.target.files?.[0])}
              />
              <label
                htmlFor="spotlight-file"
                className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line-strong px-5 text-sm font-semibold hover:bg-surface-2"
              >
                {uploading ? t('fields.uploading') : t('fields.upload')}
              </label>
              {draft.mediaId ? (
                <Button
                  variant="secondary"
                  onClick={() => setDraft((x) => ({ ...x, mediaId: null, mediaUrl: null }))}
                >
                  {t('fields.removeImage')}
                </Button>
              ) : null}
            </div>
            <p className="text-sm text-fg-muted">{t('fields.imageHint')}</p>
            {!draft.mediaId ? (
              <TextField
                label={t('fields.imageUrl')}
                value={draft.imageUrl}
                maxLength={500}
                inputMode="url"
                onChange={(e) => set('imageUrl', e.target.value)}
              />
            ) : null}
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">{t('fields.extraImages')}</legend>
            <p className="text-sm text-fg-muted">
              {t('fields.extraHint', { max: MAX_SPOTLIGHT_EXTRA_IMAGES })}
            </p>
            {draft.extras.length ? (
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {draft.extras.map((x, i) => (
                  <li key={x.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={x.url}
                      alt=""
                      className="aspect-[4/5] w-full rounded-lg object-cover ring-1 ring-line-strong"
                      referrerPolicy="no-referrer"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((d) => ({ ...d, extras: d.extras.filter((e) => e.id !== x.id) }))
                      }
                      aria-label={t('fields.removeExtra', { n: i + 1 })}
                      className="absolute -top-2 -right-2 inline-flex size-8 items-center justify-center rounded-full border border-line-strong bg-surface text-fg shadow-1 hover:bg-surface-2"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        className="size-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      >
                        <path d="M5 5l10 10M15 5 5 15" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {draft.extras.length < MAX_SPOTLIGHT_EXTRA_IMAGES ? (
              <div>
                <input
                  ref={extraRef}
                  type="file"
                  multiple
                  accept={MEDIA_MIME_TYPES.join(',')}
                  className="sr-only"
                  id="spotlight-extra-files"
                  onChange={(e) => uploadExtras(e.target.files)}
                />
                <label
                  htmlFor="spotlight-extra-files"
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line-strong px-5 text-sm font-semibold hover:bg-surface-2"
                >
                  {uploading ? t('fields.uploading') : t('fields.addImages')}
                </label>
              </div>
            ) : null}
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label={t('fields.kickerAz')}
              hint={t('fields.kickerHint')}
              value={draft.kickerAz}
              maxLength={40}
              onChange={(e) => set('kickerAz', e.target.value)}
            />
            <TextField
              label={t('fields.kickerEn')}
              value={draft.kickerEn}
              maxLength={40}
              onChange={(e) => set('kickerEn', e.target.value)}
            />
            <TextField
              label={t('fields.titleAz')}
              required
              value={draft.titleAz}
              maxLength={120}
              onChange={(e) => set('titleAz', e.target.value)}
            />
            <TextField
              label={t('fields.titleEn')}
              required
              value={draft.titleEn}
              maxLength={120}
              onChange={(e) => set('titleEn', e.target.value)}
            />
            <TextAreaField
              label={t('fields.bodyAz')}
              value={draft.bodyAz}
              maxLength={300}
              rows={3}
              onChange={(e) => set('bodyAz', e.target.value)}
            />
            <TextAreaField
              label={t('fields.bodyEn')}
              value={draft.bodyEn}
              maxLength={300}
              rows={3}
              onChange={(e) => set('bodyEn', e.target.value)}
            />
            <TextField
              label={t('fields.ctaAz')}
              value={draft.ctaAz}
              maxLength={40}
              onChange={(e) => set('ctaAz', e.target.value)}
            />
            <TextField
              label={t('fields.ctaEn')}
              value={draft.ctaEn}
              maxLength={40}
              onChange={(e) => set('ctaEn', e.target.value)}
            />
          </div>
          <TextField
            label={t('fields.href')}
            hint={t('fields.hrefHint')}
            value={draft.href}
            maxLength={500}
            onChange={(e) => set('href', e.target.value)}
          />

          <div className="grid gap-5 sm:grid-cols-4">
            <SelectField
              label={t('fields.tone')}
              value={draft.tone}
              onChange={(e) => set('tone', e.target.value as SpotlightTone)}
              options={SPOTLIGHT_TONES.map((tone) => ({
                value: tone,
                label: t(`fields.tones.${tone}`),
              }))}
            />
            <TextField
              label={t('fields.startsAt')}
              type="datetime-local"
              value={draft.startsAt}
              onChange={(e) => set('startsAt', e.target.value)}
            />
            <TextField
              label={t('fields.endsAt')}
              type="datetime-local"
              value={draft.endsAt}
              onChange={(e) => set('endsAt', e.target.value)}
            />
            <TextField
              label={t('fields.sortOrder')}
              type="number"
              min={0}
              max={999}
              value={draft.sortOrder}
              onChange={(e) => set('sortOrder', e.target.value)}
            />
          </div>
          <p className="-mt-3 text-sm text-fg-muted">
            {t('fields.toneHint')} {t('fields.datesHint')}
          </p>
          <Checkbox
            label={t('fields.active')}
            checked={draft.active}
            onChange={(e) => set('active', e.target.checked)}
          />

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <SubmitButton busy={busy} busyLabel={t('saving')}>
              {editing === 'new' ? t('create') : t('save')}
            </SubmitButton>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              {t('cancel')}
            </Button>
            {editing !== 'new' ? (
              <Button
                variant="danger"
                className="ml-auto"
                onClick={async () => {
                  if (!window.confirm(t('confirmDelete'))) return;
                  try {
                    await adminDeleteSpotlight(editing);
                    setRows((list) => list.filter((r) => r.id !== editing));
                    setEditing(null);
                  } catch (error) {
                    fail(commonApiErrorMessage(error, tErrors));
                  }
                }}
              >
                {t('delete')}
              </Button>
            ) : null}
          </div>
        </form>
      ) : null}
    </div>
  );
}

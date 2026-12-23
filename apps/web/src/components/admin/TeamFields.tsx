'use client';

import {
  MAX_MEDIA_BYTES,
  MEDIA_MIME_TYPES,
  type TeamMember,
  type TeamSettings,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { adminUploadMedia } from '@/lib/api';
import { commonApiErrorMessage } from '@/lib/forms';

const EMPTY: TeamMember = { name: '', roleAz: '', roleEn: '', photo: '', linkedin: '' };

/** The /team page's people: name, role, photo upload, LinkedIn, order. */
export function TeamFields({
  value,
  onChange,
}: {
  value: TeamSettings;
  onChange: (next: TeamSettings) => void;
}) {
  const t = useTranslations('admin.settings.team');
  const tErrors = useTranslations('errors');
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const list = value.members;
  const set = (members: TeamMember[]) => onChange({ members });
  const patch = (i: number, p: Partial<TeamMember>) =>
    set(list.map((m, j) => (j === i ? { ...m, ...p } : m)));
  const move = (i: number, by: number) => {
    const next = [...list];
    const [item] = next.splice(i, 1);
    if (item) next.splice(i + by, 0, item);
    set(next);
  };

  const upload = async (i: number, file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!(MEDIA_MIME_TYPES as readonly string[]).includes(file.type) || file.size > MAX_MEDIA_BYTES)
      return setError(t('photoInvalid'));
    setUploading(i);
    try {
      patch(i, { photo: (await adminUploadMedia(file)).url });
    } catch (caught) {
      setError(commonApiErrorMessage(caught, tErrors));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {list.map((m, i) => (
        <fieldset key={i} className="flex flex-col gap-4 rounded-control border border-line p-4">
          <legend className="px-1 text-sm font-semibold">{m.name || t('person')}</legend>
          <div className="flex flex-wrap items-center gap-4">
            {m.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.photo} alt="" className="size-16 rounded-xl object-cover" />
            ) : null}
            <label className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line-strong px-4 text-sm font-semibold focus-within:outline-2 focus-within:outline-accent hover:bg-surface-2">
              {uploading === i ? t('uploading') : t('photo')}
              <input
                type="file"
                accept={MEDIA_MIME_TYPES.join(',')}
                className="sr-only"
                onChange={(e) => void upload(i, e.target.files?.[0])}
              />
            </label>
            {m.photo ? (
              <Button size="sm" variant="secondary" onClick={() => patch(i, { photo: '' })}>
                {t('removePhoto')}
              </Button>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={t('name')}
              value={m.name}
              maxLength={80}
              required
              onChange={(e) => patch(i, { name: e.target.value })}
            />
            <TextField
              label="LinkedIn"
              type="url"
              placeholder="https://www.linkedin.com/in/…"
              value={m.linkedin}
              onChange={(e) => patch(i, { linkedin: e.target.value })}
            />
            <TextField
              label={t('roleAz')}
              value={m.roleAz}
              maxLength={80}
              onChange={(e) => patch(i, { roleAz: e.target.value })}
            />
            <TextField
              label={t('roleEn')}
              value={m.roleEn}
              maxLength={80}
              onChange={(e) => patch(i, { roleEn: e.target.value })}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={i === 0} onClick={() => move(i, -1)}>
              {t('up')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={i === list.length - 1}
              onClick={() => move(i, 1)}
            >
              {t('down')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => set(list.filter((_, j) => j !== i))}
            >
              {t('remove')}
            </Button>
          </div>
        </fieldset>
      ))}
      {list.length < 16 ? (
        <Button variant="secondary" className="self-start" onClick={() => set([...list, EMPTY])}>
          {t('add')}
        </Button>
      ) : null}
    </div>
  );
}

'use client';

import type { OwnPublicProfile } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { Link } from '@/i18n/navigation';
import { ApiClientError, updatePublicProfile } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

export function PublicProfileForm({ initial }: { initial: OwnPublicProfile }) {
  const t = useTranslations('profile.public');
  const tErrors = useTranslations('errors');
  const [p, setP] = useState(initial);
  const [skills, setSkills] = useState(initial.skills.join(', '));
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const set = <K extends keyof OwnPublicProfile>(key: K, value: OwnPublicProfile[K]) =>
    setP((v) => ({ ...v, [key]: value }));
  const setLink = (key: keyof OwnPublicProfile['links'], value: string) =>
    setP((v) => ({ ...v, links: { ...v.links, [key]: value } }));

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setAlert(null);
        try {
          const saved = await updatePublicProfile({
            handle: p.handle,
            headline: p.headline,
            bio: p.bio,
            location: p.location,
            skills: skills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            links: p.links,
            visibility: p.visibility,
          });
          setP(saved);
          setAlert({ tone: 'success', message: t('saved', { completeness: saved.completeness }) });
        } catch (caught) {
          const code = caught instanceof ApiClientError ? caught.code : null;
          setAlert({
            tone: 'error',
            message:
              code === 'HANDLE_TAKEN'
                ? t('handleTaken')
                : code === 'VALIDATION_FAILED'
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
        <FormAlert tone={alert.tone} ref={ref}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}
      <div className="flex items-center gap-3">
        <div
          className="h-2 flex-1 rounded-full bg-surface-3"
          role="progressbar"
          aria-valuenow={p.completeness}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t('completeness')}
        >
          <div className="h-full rounded-full bg-success" style={{ width: `${p.completeness}%` }} />
        </div>
        <span className="text-sm font-semibold tabular-nums">{p.completeness}%</span>
      </div>
      <TextField
        label={t('handle')}
        hint={t('handleHint')}
        value={p.handle}
        maxLength={30}
        onChange={(e) => set('handle', e.target.value.toLowerCase())}
        required
      />
      <TextField
        label={t('headline')}
        hint={t('headlineHint')}
        value={p.headline}
        maxLength={120}
        onChange={(e) => set('headline', e.target.value)}
      />
      <TextAreaField
        label={t('bio')}
        value={p.bio}
        rows={4}
        maxLength={1000}
        onChange={(e) => set('bio', e.target.value)}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t('location')}
          value={p.location}
          maxLength={80}
          onChange={(e) => set('location', e.target.value)}
        />
        <TextField
          label={t('skills')}
          hint={t('skillsHint')}
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
        />
      </div>
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold">{t('links')}</legend>
        <TextField
          label="LinkedIn"
          type="url"
          placeholder="https://linkedin.com/in/…"
          value={p.links.linkedin ?? ''}
          onChange={(e) => setLink('linkedin', e.target.value)}
        />
        <TextField
          label="GitHub"
          type="url"
          placeholder="https://github.com/…"
          value={p.links.github ?? ''}
          onChange={(e) => setLink('github', e.target.value)}
        />
        <TextField
          label={t('website')}
          type="url"
          placeholder="https://"
          value={p.links.website ?? ''}
          onChange={(e) => setLink('website', e.target.value)}
        />
        <TextField
          label="X"
          type="url"
          placeholder="https://x.com/…"
          value={p.links.x ?? ''}
          onChange={(e) => setLink('x', e.target.value)}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">{t('visibility')}</legend>
        {(['public', 'members', 'private'] as const).map((v) => (
          <label
            key={v}
            className="flex cursor-pointer items-start gap-3 rounded-control border border-line p-3 has-[:checked]:border-primary has-[:checked]:bg-primary-soft/50"
          >
            <input
              type="radio"
              name="visibility"
              value={v}
              checked={p.visibility === v}
              onChange={() => set('visibility', v)}
              className="mt-1 size-4 accent-[var(--color-primary)]"
            />
            <span>
              <span className="block text-sm font-semibold">{t(`visibilities.${v}`)}</span>
              <span className="block text-sm text-fg-muted">{t(`visibilityHints.${v}`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton busy={busy} busyLabel={t('saving')}>
          {t('save')}
        </SubmitButton>
        <Link
          href={`/members/${p.handle}`}
          className="text-sm text-accent underline-offset-4 hover:underline"
        >
          {t('view')}
        </Link>
      </div>
    </form>
  );
}

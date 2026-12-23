'use client';

import type { MentorApplicationInput, MentorOffering, MentorProfile } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import { ApiClientError, applyAsMentor, updateMentorProfile } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

const splitTags = (value: string) =>
  value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * The mentor profile form. Members use it to apply or edit their own profile; the admin panel
 * passes `onSave` (and its own fields as `before` / `after`) to add or edit someone else.
 */
export function MentorApplyForm({
  existing,
  onSave,
  before,
  after,
  submitLabel,
}: {
  existing: MentorProfile | null;
  /** Replaces the member's own apply/update call. Return a message to show, or nothing. */
  onSave?: (body: MentorApplicationInput) => Promise<string | void>;
  before?: React.ReactNode;
  after?: React.ReactNode;
  submitLabel?: string;
}) {
  const t = useTranslations('mentors.apply');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [expertise, setExpertise] = useState(existing?.expertise.join(', ') ?? '');
  const [topics, setTopics] = useState(existing?.topics ?? '');
  const [role, setRole] = useState(existing?.role ?? '');
  const [company, setCompany] = useState(existing?.company ?? '');
  const [years, setYears] = useState(String(existing?.yearsExperience ?? ''));
  const [availability, setAvailability] = useState(existing?.availability ?? '');
  const [calendlyUrl, setCalendlyUrl] = useState(existing?.calendlyUrl ?? '');
  const [bio, setBio] = useState(existing?.bio ?? '');
  const [achievements, setAchievements] = useState((existing?.achievements ?? []).join('\n'));
  const [sessionMinutes, setSessionMinutes] = useState(String(existing?.sessionMinutes ?? 30));
  const [offerings, setOfferings] = useState<MentorOffering[]>(existing?.offerings ?? []);
  const [capacity, setCapacity] = useState(String(existing?.monthlyCapacity ?? 2));
  const [online, setOnline] = useState(existing ? existing.formats.includes('online') : true);
  const [offline, setOffline] = useState(existing ? existing.formats.includes('offline') : false);
  const [az, setAz] = useState(existing ? existing.languages.includes('az') : true);
  const [en, setEn] = useState(existing ? existing.languages.includes('en') : false);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const submit = async () => {
    setBusy(true);
    setAlert(null);
    const body = {
      expertise: splitTags(expertise),
      topics,
      role,
      company,
      yearsExperience: Number(years) || 0,
      availability,
      monthlyCapacity: Number(capacity) || 0,
      formats: [...(online ? ['online' as const] : []), ...(offline ? ['offline' as const] : [])],
      languages: [...(az ? ['az' as const] : []), ...(en ? ['en' as const] : [])],
      calendlyUrl: calendlyUrl.trim() || null,
      bio,
      achievements: achievements
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      sessionMinutes: Number(sessionMinutes) || 30,
      offerings: offerings.filter((o) => o.title.trim().length >= 2),
    };
    try {
      if (onSave) {
        const message = await onSave(body);
        if (message) setAlert({ tone: 'success', message });
        return;
      }
      if (existing && existing.status !== 'rejected') await updateMentorProfile(body);
      else await applyAsMentor(body);
      setAlert({
        tone: 'success',
        message: existing && existing.status !== 'rejected' ? t('saved') : t('sent'),
      });
      router.refresh();
    } catch (caught) {
      setAlert({
        tone: 'error',
        message:
          caught instanceof ApiClientError && caught.code === 'VALIDATION_FAILED'
            ? t('invalid')
            : caught instanceof ApiClientError && caught.code === 'MENTOR_APPLICATION_EXISTS'
              ? t('exists')
              : commonApiErrorMessage(caught, tErrors),
      });
    } finally {
      setBusy(false);
      focusSoon(ref);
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
      {alert ? (
        <FormAlert tone={alert.tone} ref={ref}>
          <p>{alert.message}</p>
        </FormAlert>
      ) : null}
      {before}
      <TextField
        label={t('expertise')}
        hint={t('expertiseHint')}
        value={expertise}
        onChange={(e) => setExpertise(e.target.value)}
        required
      />
      <TextAreaField
        label={t('topics')}
        hint={t('topicsHint')}
        value={topics}
        rows={4}
        maxLength={1000}
        onChange={(e) => setTopics(e.target.value)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t('role')}
          value={role}
          maxLength={100}
          onChange={(e) => setRole(e.target.value)}
        />
        <TextField
          label={t('company')}
          value={company}
          maxLength={100}
          onChange={(e) => setCompany(e.target.value)}
        />
        <TextField
          label={t('years')}
          type="number"
          min={0}
          max={60}
          value={years}
          onChange={(e) => setYears(e.target.value)}
          required
        />
        <TextField
          label={t('capacity')}
          hint={t('capacityHint')}
          type="number"
          min={0}
          max={30}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />
      </div>
      <TextField
        label={t('availability')}
        hint={t('availabilityHint')}
        value={availability}
        maxLength={200}
        onChange={(e) => setAvailability(e.target.value)}
      />
      <TextField
        label={t('calendly')}
        hint={t('calendlyHint')}
        type="url"
        placeholder="https://calendly.com/…"
        value={calendlyUrl}
        onChange={(e) => setCalendlyUrl(e.target.value)}
      />
      <TextField
        label={t('sessionMinutes')}
        type="number"
        min={15}
        max={120}
        step={15}
        value={sessionMinutes}
        onChange={(e) => setSessionMinutes(e.target.value)}
      />
      <TextAreaField
        label={t('bio')}
        hint={t('bioHint')}
        value={bio}
        rows={6}
        maxLength={5000}
        onChange={(e) => setBio(e.target.value)}
      />
      <TextAreaField
        label={t('achievements')}
        hint={t('achievementsHint')}
        value={achievements}
        rows={4}
        onChange={(e) => setAchievements(e.target.value)}
      />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t('offerings')}</legend>
        <p className="text-sm text-fg-muted">{t('offeringsHint')}</p>
        {offerings.map((o, i) => (
          <div
            key={i}
            className="grid gap-3 rounded-control border border-line p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
          >
            <TextField
              label={t('offeringTitle')}
              value={o.title}
              maxLength={80}
              onChange={(e) =>
                setOfferings((list) =>
                  list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)),
                )
              }
            />
            <TextField
              label={t('offeringMinutes')}
              type="number"
              min={15}
              max={120}
              step={15}
              value={String(o.minutes)}
              onChange={(e) =>
                setOfferings((list) =>
                  list.map((x, j) =>
                    j === i ? { ...x, minutes: Number(e.target.value) || 30 } : x,
                  ),
                )
              }
            />
            <TextAreaField
              label={t('offeringDescription')}
              value={o.description}
              rows={2}
              maxLength={400}
              onChange={(e) =>
                setOfferings((list) =>
                  list.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)),
                )
              }
              className="sm:col-span-2"
            />
            <button
              type="button"
              onClick={() => setOfferings((list) => list.filter((_, j) => j !== i))}
              className="min-h-9 justify-self-start rounded-full px-3 text-sm text-danger hover:bg-danger-soft"
            >
              {t('removeOffering')}
            </button>
          </div>
        ))}
        {offerings.length < 6 ? (
          <button
            type="button"
            onClick={() =>
              setOfferings((list) => [...list, { title: '', description: '', minutes: 30 }])
            }
            className="min-h-11 self-start rounded-full border border-dashed border-line-strong px-4 text-sm hover:border-accent"
          >
            + {t('addOffering')}
          </button>
        ) : null}
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t('formats')}</legend>
        <Checkbox
          label={t('online')}
          checked={online}
          onChange={(e) => setOnline(e.target.checked)}
        />
        <Checkbox
          label={t('offline')}
          checked={offline}
          onChange={(e) => setOffline(e.target.checked)}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold">{t('languages')}</legend>
        <Checkbox label="Azərbaycanca" checked={az} onChange={(e) => setAz(e.target.checked)} />
        <Checkbox label="English" checked={en} onChange={(e) => setEn(e.target.checked)} />
      </fieldset>
      {after}
      {onSave ? null : <p className="text-sm text-fg-muted">{t('publicNote')}</p>}
      <SubmitButton busy={busy} busyLabel={t('sending')} className="self-start">
        {submitLabel ?? (existing && existing.status !== 'rejected' ? t('save') : t('submit'))}
      </SubmitButton>
    </form>
  );
}

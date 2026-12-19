'use client';

import type { MentorProfile } from '@strativu/shared';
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

export function MentorApplyForm({ existing }: { existing: MentorProfile | null }) {
  const t = useTranslations('mentors.apply');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [expertise, setExpertise] = useState(existing?.expertise.join(', ') ?? '');
  const [topics, setTopics] = useState(existing?.topics ?? '');
  const [role, setRole] = useState(existing?.role ?? '');
  const [company, setCompany] = useState(existing?.company ?? '');
  const [years, setYears] = useState(String(existing?.yearsExperience ?? ''));
  const [availability, setAvailability] = useState(existing?.availability ?? '');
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
    };
    try {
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
      <SubmitButton busy={busy} busyLabel={t('sending')} className="self-start">
        {existing && existing.status !== 'rejected' ? t('save') : t('submit')}
      </SubmitButton>
    </form>
  );
}

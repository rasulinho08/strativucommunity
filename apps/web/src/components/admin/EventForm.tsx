'use client';

import {
  EVENT_FORMATS,
  EVENT_STATUSES,
  type EventCategory,
  type AdminEvent,
  type EventInput,
} from '@strativu/shared';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import { adminCreateEvent, adminDeleteEvent, adminUpdateEvent, ApiClientError } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

/** <input type="datetime-local"> value in Baku time (UTC+4, no DST) ↔ ISO string. */
const toLocal = (iso: string) =>
  new Date(new Date(iso).getTime() + 4 * 3600_000).toISOString().slice(0, 16);
const fromLocal = (value: string) => `${value}:00+04:00`;

export function EventForm({
  event,
  categories,
}: {
  event?: AdminEvent;
  categories: EventCategory[];
}) {
  const locale = useLocale();
  const t = useTranslations('admin.events.form');
  const tEvents = useTranslations('events');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [v, setV] = useState(() => {
    const now = Date.now();
    return {
      title: event?.title ?? '',
      slug: event?.slug ?? '',
      summary: event?.summary ?? '',
      description: event?.description ?? '',
      type: event?.type ?? categories.find((c) => c.active)?.slug ?? 'meetup',
      format: event?.format ?? 'offline',
      location: event?.location ?? '',
      onlineUrl: event?.onlineUrl ?? '',
      startsAt: toLocal(event?.startsAt ?? new Date(now + 7 * 86400_000).toISOString()),
      endsAt: toLocal(event?.endsAt ?? new Date(now + 7 * 86400_000 + 2 * 3600_000).toISOString()),
      capacity: event?.capacity ? String(event.capacity) : '',
      registrationOpen: event?.registrationOpen ?? true,
      coverImageUrl: event?.coverImageUrl ?? '',
      language: event?.language ?? 'az',
      hostName: event?.hostName ?? 'Strativu Community',
      status: event?.status ?? 'draft',
    };
  });
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const set = (key: keyof typeof v, value: string | boolean) =>
    setV((s) => ({ ...s, [key]: value }));

  const submit = async () => {
    setBusy(true);
    setAlert(null);
    const body: EventInput = {
      ...v,
      slug: v.slug || undefined,
      onlineUrl: v.onlineUrl || null,
      coverImageUrl: v.coverImageUrl || null,
      capacity: v.capacity ? Number(v.capacity) : null,
      startsAt: fromLocal(v.startsAt),
      endsAt: fromLocal(v.endsAt),
      type: v.type as EventInput['type'],
      format: v.format as EventInput['format'],
      status: v.status as EventInput['status'],
      language: v.language as 'az' | 'en',
    };
    try {
      if (event) {
        await adminUpdateEvent(event.id, body);
        setAlert({ tone: 'success', message: t('saved') });
        router.refresh();
      } else {
        const created = await adminCreateEvent(body);
        router.push(`/admin/events/${created.id}`);
      }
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
        label={t('title')}
        value={v.title}
        maxLength={150}
        onChange={(e) => set('title', e.target.value)}
        required
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <SelectField
          label={t('type')}
          value={v.type}
          onChange={(e) => set('type', e.target.value)}
          options={categories
            .filter((c) => c.active || c.slug === event?.type)
            .map((c) => ({ value: c.slug, label: locale === 'az' ? c.nameAz : c.nameEn }))}
        />
        <SelectField
          label={t('format')}
          value={v.format}
          onChange={(e) => set('format', e.target.value)}
          options={EVENT_FORMATS.map((x) => ({ value: x, label: tEvents(`formats.${x}`) }))}
        />
        <SelectField
          label={t('status')}
          value={v.status}
          onChange={(e) => set('status', e.target.value)}
          options={EVENT_STATUSES.map((x) => ({ value: x, label: t(`statuses.${x}`) }))}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t('startsAt')}
          hint={t('bakuTime')}
          type="datetime-local"
          value={v.startsAt}
          onChange={(e) => set('startsAt', e.target.value)}
          required
        />
        <TextField
          label={t('endsAt')}
          type="datetime-local"
          value={v.endsAt}
          onChange={(e) => set('endsAt', e.target.value)}
          required
        />
        <TextField
          label={t('location')}
          value={v.location}
          maxLength={200}
          onChange={(e) => set('location', e.target.value)}
        />
        <TextField
          label={t('onlineUrl')}
          hint={t('onlineUrlHint')}
          type="url"
          value={v.onlineUrl}
          onChange={(e) => set('onlineUrl', e.target.value)}
        />
        <TextField
          label={t('capacity')}
          hint={t('capacityHint')}
          type="number"
          min={1}
          value={v.capacity}
          onChange={(e) => set('capacity', e.target.value)}
        />
        <TextField
          label={t('host')}
          value={v.hostName}
          maxLength={100}
          onChange={(e) => set('hostName', e.target.value)}
        />
      </div>
      <TextAreaField
        label={t('summary')}
        value={v.summary}
        rows={2}
        maxLength={300}
        onChange={(e) => set('summary', e.target.value)}
      />
      <TextAreaField
        label={t('description')}
        hint={t('markdown')}
        value={v.description}
        rows={10}
        onChange={(e) => set('description', e.target.value)}
        className="[&_textarea]:font-mono [&_textarea]:text-sm"
      />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField
          label={t('cover')}
          type="url"
          value={v.coverImageUrl}
          onChange={(e) => set('coverImageUrl', e.target.value)}
          className="sm:col-span-2"
        />
        <SelectField
          label={t('language')}
          value={v.language}
          onChange={(e) => set('language', e.target.value)}
          options={[
            { value: 'az', label: 'Azərbaycanca' },
            { value: 'en', label: 'English' },
          ]}
        />
      </div>
      <TextField
        label={t('slug')}
        hint={t('slugHint')}
        value={v.slug}
        onChange={(e) => set('slug', e.target.value)}
      />
      <Checkbox
        label={t('registrationOpen')}
        checked={v.registrationOpen}
        onChange={(e) => set('registrationOpen', e.target.checked)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton busy={busy} busyLabel={t('saving')}>
          {event ? t('save') : t('create')}
        </SubmitButton>
        {event ? (
          <Button
            variant="secondary"
            onClick={async () => {
              if (!window.confirm(t('deleteConfirm'))) return;
              await adminDeleteEvent(event.id);
              router.push('/admin/events');
            }}
          >
            {t('delete')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

'use client';

import {
  SOCIAL_CHANNEL_KEYS,
  type AnnouncementSettings,
  type MentorshipSettings,
  type SeasonalSettings,
  type SettingKey,
  type SiteSettings,
  type SocialChannel,
  type SocialChannelKey,
  type SocialsSettings,
  type TeamSettings,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useRef, useState, type ReactNode } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TextAreaField } from '@/components/ui/TextAreaField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import { adminSaveSettings, ApiClientError } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';
import { TeamFields } from './TeamFields';

function Section<K extends SettingKey>({
  id,
  settingKey,
  value,
  children,
}: {
  id: string;
  settingKey: K;
  value: SiteSettings[K];
  children: ReactNode;
}) {
  const t = useTranslations('admin.settings');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-5 rounded-panel border border-line bg-surface p-6 shadow-1"
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-heading font-semibold">
          {t(`${settingKey}.title` as 'mentorship.title')}
        </h2>
        <p className="text-sm text-fg-muted">{t(`${settingKey}.lead` as 'mentorship.lead')}</p>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setAlert(null);
          try {
            await adminSaveSettings(settingKey, value);
            setAlert({ tone: 'success', message: t('saved') });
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
        }}
        className="flex flex-col gap-5"
      >
        {alert ? (
          <FormAlert tone={alert.tone} ref={ref}>
            <p>{alert.message}</p>
          </FormAlert>
        ) : null}
        {children}
        <SubmitButton busy={busy} busyLabel={t('saving')} className="self-start">
          {t('save')}
        </SubmitButton>
      </form>
    </section>
  );
}

export function SettingsForms({ initial }: { initial: SiteSettings }) {
  const t = useTranslations('admin.settings');
  const [a, setA] = useState<AnnouncementSettings>(initial.announcement);
  const [se, setSe] = useState<SeasonalSettings>(initial.seasonal);
  const [m, setM] = useState<MentorshipSettings>(initial.mentorship);
  const [team, setTeam] = useState<TeamSettings>(initial.team);
  const [so, setSo] = useState<SocialsSettings>(() => ({
    ...initial.socials,
    channels: SOCIAL_CHANNEL_KEYS.map(
      (key) =>
        initial.socials.channels.find((c) => c.key === key) ?? {
          key,
          visible: true,
          count: '',
          noteAz: '',
          noteEn: '',
        },
    ),
  }));
  const setChannel = (key: SocialChannelKey, patch: Partial<SocialChannel>) =>
    setSo((x) => ({
      ...x,
      channels: x.channels.map((c) => (c.key === key ? { ...c, ...patch } : c)),
    }));
  const setAnn = <K extends keyof AnnouncementSettings>(k: K, v: AnnouncementSettings[K]) =>
    setA((x) => ({ ...x, [k]: v }));
  const setMen = <K extends keyof MentorshipSettings>(k: K, v: MentorshipSettings[K]) =>
    setM((x) => ({ ...x, [k]: v }));

  return (
    <div className="flex flex-col gap-8">
      <Section id="s-mentorship" settingKey="mentorship" value={m}>
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField
            label={t('mentorship.status')}
            value={m.status}
            onChange={(e) => setMen('status', e.target.value as MentorshipSettings['status'])}
            options={(['open', 'paused', 'closed'] as const).map((v) => ({
              value: v,
              label: t(`mentorship.statuses.${v}`),
            }))}
          />
          <SelectField
            label={t('mentorship.pricing')}
            value={m.pricing}
            onChange={(e) => setMen('pricing', e.target.value as MentorshipSettings['pricing'])}
            options={[
              { value: 'free', label: t('mentorship.free') },
              { value: 'paid', label: t('mentorship.paid') },
            ]}
          />
          <TextField
            label={t('mentorship.sessionMinutes')}
            type="number"
            min={15}
            max={180}
            value={String(m.sessionMinutes)}
            onChange={(e) => setMen('sessionMinutes', Number(e.target.value) || 30)}
          />
          <TextField
            label={t('mentorship.participantLimit')}
            hint={t('mentorship.participantLimitHint')}
            type="number"
            min={1}
            max={50}
            value={m.participantLimit === null ? '' : String(m.participantLimit)}
            onChange={(e) =>
              setMen('participantLimit', e.target.value ? Number(e.target.value) : null)
            }
          />
          <TextField
            label={t('mentorship.cancellationHours')}
            type="number"
            min={0}
            max={168}
            value={String(m.cancellationHours)}
            onChange={(e) => setMen('cancellationHours', Number(e.target.value) || 0)}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t('mentorship.frequencyAz')}
            hint={t('mentorship.frequencyHint')}
            value={m.frequencyAz}
            maxLength={120}
            onChange={(e) => setMen('frequencyAz', e.target.value)}
          />
          <TextField
            label={t('mentorship.frequencyEn')}
            value={m.frequencyEn}
            maxLength={120}
            onChange={(e) => setMen('frequencyEn', e.target.value)}
          />
          <TextField
            label={t('mentorship.priceNoteAz')}
            value={m.priceNoteAz}
            maxLength={200}
            onChange={(e) => setMen('priceNoteAz', e.target.value)}
          />
          <TextField
            label={t('mentorship.priceNoteEn')}
            value={m.priceNoteEn}
            maxLength={200}
            onChange={(e) => setMen('priceNoteEn', e.target.value)}
          />
          <TextAreaField
            label={t('mentorship.introAz')}
            hint={t('mentorship.introHint')}
            value={m.introAz}
            rows={3}
            maxLength={600}
            onChange={(e) => setMen('introAz', e.target.value)}
          />
          <TextAreaField
            label={t('mentorship.introEn')}
            value={m.introEn}
            rows={3}
            maxLength={600}
            onChange={(e) => setMen('introEn', e.target.value)}
          />
        </div>
        <Checkbox
          label={t('mentorship.pilot')}
          checked={m.pilot}
          onChange={(e) => setMen('pilot', e.target.checked)}
        />
        <Checkbox
          label={t('mentorship.feedbackEnabled')}
          checked={m.feedbackEnabled}
          onChange={(e) => setMen('feedbackEnabled', e.target.checked)}
        />
      </Section>

      <Section id="s-team" settingKey="team" value={team}>
        <TeamFields value={team} onChange={setTeam} />
      </Section>

      <Section id="s-socials" settingKey="socials" value={so}>
        <Checkbox
          label={t('socials.enabled')}
          checked={so.enabled}
          onChange={(e) => setSo((x) => ({ ...x, enabled: e.target.checked }))}
        />
        {so.channels.map((c) => (
          <fieldset
            key={c.key}
            className="grid gap-4 rounded-control border border-line p-4 sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_minmax(0,1fr)]"
          >
            <legend className="px-1 text-sm font-semibold">{t(`socials.channel.${c.key}`)}</legend>
            <TextField
              label={t('socials.count')}
              hint={t('socials.countHint')}
              value={c.count}
              maxLength={20}
              onChange={(e) => setChannel(c.key, { count: e.target.value })}
            />
            <TextField
              label={t('socials.noteAz')}
              value={c.noteAz}
              maxLength={140}
              onChange={(e) => setChannel(c.key, { noteAz: e.target.value })}
            />
            <TextField
              label={t('socials.noteEn')}
              value={c.noteEn}
              maxLength={140}
              onChange={(e) => setChannel(c.key, { noteEn: e.target.value })}
            />
            <Checkbox
              label={t('socials.visible')}
              checked={c.visible}
              onChange={(e) => setChannel(c.key, { visible: e.target.checked })}
            />
          </fieldset>
        ))}
      </Section>

      <Section id="s-announcement" settingKey="announcement" value={a}>
        <Checkbox
          label={t('announcement.enabled')}
          checked={a.enabled}
          onChange={(e) => setAnn('enabled', e.target.checked)}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t('announcement.textAz')}
            value={a.textAz}
            maxLength={160}
            onChange={(e) => setAnn('textAz', e.target.value)}
          />
          <TextField
            label={t('announcement.textEn')}
            value={a.textEn}
            maxLength={160}
            onChange={(e) => setAnn('textEn', e.target.value)}
          />
          <TextField
            label={t('announcement.linkLabelAz')}
            value={a.linkLabelAz}
            maxLength={40}
            onChange={(e) => setAnn('linkLabelAz', e.target.value)}
          />
          <TextField
            label={t('announcement.linkLabelEn')}
            value={a.linkLabelEn}
            maxLength={40}
            onChange={(e) => setAnn('linkLabelEn', e.target.value)}
          />
        </div>
        <TextField
          label={t('announcement.href')}
          hint={t('announcement.hrefHint')}
          value={a.href}
          maxLength={300}
          onChange={(e) => setAnn('href', e.target.value)}
        />
      </Section>

      <Section id="s-seasonal" settingKey="seasonal" value={se}>
        <SelectField
          label={t('seasonal.theme')}
          value={se.theme}
          onChange={(e) =>
            setSe((x) => ({ ...x, theme: e.target.value as SeasonalSettings['theme'] }))
          }
          options={(['none', 'new_year'] as const).map((v) => ({
            value: v,
            label: t(`seasonal.themes.${v}`),
          }))}
        />
        <Checkbox
          label={t('seasonal.snow')}
          checked={se.snow}
          onChange={(e) => setSe((x) => ({ ...x, snow: e.target.checked }))}
        />
      </Section>
    </div>
  );
}

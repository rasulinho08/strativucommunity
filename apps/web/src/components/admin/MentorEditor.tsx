'use client';

import type { AdminMentorDetail } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { MentorApplyForm } from '@/components/community/MentorApplyForm';
import { Checkbox } from '@/components/ui/Checkbox';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { useRouter } from '@/i18n/navigation';
import { adminCreateMentor, adminEditMentor } from '@/lib/api';

type Status = 'approved' | 'paused' | 'pending';

/** Add a mentor on their behalf, or edit one: account fields around the shared mentor form. */
export function MentorEditor({ mentor }: { mentor: AdminMentorDetail | null }) {
  const t = useTranslations('admin.mentors.editor');
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState(mentor?.headline ?? '');
  const [linkedin, setLinkedin] = useState(mentor?.linkedin ?? '');
  const [status, setStatus] = useState<Status>(
    mentor && mentor.mentor.status !== 'rejected' ? mentor.mentor.status : 'approved',
  );
  const [featured, setFeatured] = useState(mentor?.mentor.featured ?? false);
  const [sortOrder, setSortOrder] = useState(String(mentor?.mentor.sortOrder ?? 0));
  const [consent, setConsent] = useState(false);

  return (
    <MentorApplyForm
      existing={mentor?.mentor ?? null}
      submitLabel={mentor ? t('save') : t('create')}
      onSave={async (body) => {
        const shared = {
          ...body,
          headline,
          linkedin: linkedin.trim() || null,
          status,
          featured,
          sortOrder: Number(sortOrder) || 0,
        };
        if (mentor) {
          await adminEditMentor(mentor.memberId, shared);
          router.refresh();
          return t('saved');
        }
        await adminCreateMentor({ ...shared, name, email, consent: consent as true });
        router.push(`/admin/mentors?status=${status}`);
      }}
      before={
        <>
          {mentor ? null : (
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label={t('name')}
                value={name}
                minLength={2}
                maxLength={100}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <TextField
                label={t('email')}
                hint={t('emailHint')}
                type="email"
                value={email}
                maxLength={254}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}
          <TextField
            label={t('headline')}
            hint={t('headlineHint')}
            value={headline}
            maxLength={120}
            onChange={(e) => setHeadline(e.target.value)}
          />
          <TextField
            label="LinkedIn"
            type="url"
            placeholder="https://www.linkedin.com/in/…"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
          />
        </>
      }
      after={
        <fieldset className="flex flex-col gap-5 rounded-control border border-line p-5">
          <legend className="px-1 text-sm font-semibold">{t('publishing')}</legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectField
              label={t('status')}
              value={status}
              onChange={(e) => setStatus(e.target.value as Status)}
              options={(['approved', 'paused', 'pending'] as const).map((value) => ({
                value,
                label: t(`statuses.${value}`),
              }))}
            />
            <TextField
              label={t('sortOrder')}
              hint={t('sortOrderHint')}
              type="number"
              min={0}
              max={1000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </div>
          <Checkbox
            label={t('featured')}
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
          />
          {mentor ? null : (
            <Checkbox
              label={t('consent')}
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              required
            />
          )}
        </fieldset>
      }
    />
  );
}

'use client';

import {
  JOURNEY_STAGES,
  USER_ROLES,
  type AdminMember,
  type JourneyStage,
  type UserRole,
} from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { SelectField } from '@/components/ui/SelectField';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useRouter } from '@/i18n/navigation';
import { adminDeleteMember, adminUpdateMember, ApiClientError } from '@/lib/api';
import { commonApiErrorMessage, focusSoon } from '@/lib/forms';

type Result = { tone: 'success' | 'error'; message: string } | null;

/** Change a member's journey stage / role, and delete them (two-step confirmation). */
export function AdminMemberControls({ member }: { member: AdminMember }) {
  const t = useTranslations();
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const [stage, setStage] = useState<JourneyStage>(member.journeyStage);
  const [role, setRole] = useState<UserRole>(member.role);
  const [saved, setSaved] = useState({ stage: member.journeyStage, role: member.role });
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const deleteErrorRef = useRef<HTMLDivElement>(null);

  const errorMessage = (error: unknown) =>
    error instanceof ApiClientError && error.code === 'LAST_ADMIN'
      ? t('admin.member.lastAdmin')
      : commonApiErrorMessage(error, tErrors);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setResult(null);
    try {
      const updated = await adminUpdateMember(member.id, {
        ...(stage !== saved.stage ? { journeyStage: stage } : {}),
        ...(role !== saved.role ? { role } : {}),
      });
      setSaved({ stage: updated.journeyStage, role: updated.role });
      setResult({ tone: 'success', message: t('admin.member.saved') });
      router.refresh();
    } catch (error) {
      setResult({ tone: 'error', message: errorMessage(error) });
      focusSoon(resultRef);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await adminDeleteMember(member.id);
      router.replace('/admin/members');
    } catch (error) {
      setDeleting(false);
      setDeleteError(errorMessage(error));
      focusSoon(deleteErrorRef);
    }
  };

  const dirty = stage !== saved.stage || role !== saved.role;

  return (
    <div className="flex flex-col gap-10">
      <form
        onSubmit={(event) => void save(event)}
        aria-labelledby="manage-title"
        className="flex flex-col gap-5"
      >
        <h2 id="manage-title" className="text-heading font-semibold">
          {t('admin.member.manageTitle')}
        </h2>
        <SelectField
          label={t('admin.member.stage')}
          value={stage}
          onChange={(event) => setStage(event.target.value as JourneyStage)}
          options={JOURNEY_STAGES.map((value) => ({
            value,
            label: t(`options.journeyStages.${value}`),
          }))}
        />
        <SelectField
          label={t('admin.member.role')}
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole)}
          options={USER_ROLES.map((value) => ({ value, label: t(`options.roles.${value}`) }))}
        />
        <div className="flex flex-col items-start gap-4">
          <SubmitButton busy={saving} busyLabel={t('common.saving')} size="md">
            {t('common.save')}
          </SubmitButton>
          <div aria-live="polite">
            {result && !dirty ? (
              <FormAlert tone={result.tone} ref={resultRef}>
                <p>{result.message}</p>
              </FormAlert>
            ) : result?.tone === 'error' ? (
              <FormAlert tone="error" ref={resultRef}>
                <p>{result.message}</p>
              </FormAlert>
            ) : null}
          </div>
        </div>
      </form>

      <section
        aria-labelledby="delete-member-title"
        className="flex flex-col gap-4 border-t border-line/60 pt-8"
      >
        <h2 id="delete-member-title" className="text-heading font-semibold">
          {t('admin.member.deleteTitle')}
        </h2>
        <p className="text-sm text-fg-muted">
          {t('admin.member.deleteBody', { name: member.name })}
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
              {deleting
                ? t('admin.member.deleting')
                : t('admin.member.deleteConfirm', { name: member.name })}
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
            {t('admin.member.deleteStart')}
          </Button>
        )}
      </section>
    </div>
  );
}

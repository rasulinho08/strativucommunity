'use client';

import { APPLICATION_STAGES, type ApplicationItem, type ApplicationStage } from '@strativu/shared';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Link, useRouter } from '@/i18n/navigation';
import { adminDeleteApplication, adminUpdateApplication } from '@/lib/api';
import { cn } from '@/lib/cn';
import { commonApiErrorMessage } from '@/lib/forms';

const link = 'underline underline-offset-4 hover:text-accent wrap-anywhere';

/** Applicants type their profile freely; only a real LinkedIn address becomes a link. */
function linkedinUrl(raw: string): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return /(^|\.)linkedin\.com$/i.test(url.hostname) ? `https://${url.host}${url.pathname}` : null;
  } catch {
    return null;
  }
}

/** One applicant: contact details, stage, private note and, unfolded, every answer. */
export function ApplicationCard({ item, when }: { item: ApplicationItem; when: string }) {
  const t = useTranslations('admin.mentorship.applications');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const noteId = useId();
  const [stage, setStage] = useState(item.stage);
  const [note, setNote] = useState(item.note);
  const [saved, setSaved] = useState(item.note);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const linkedin = linkedinUrl(item.linkedin);
  const phone = item.phone.replace(/[^\d+]/g, '');

  const run = async (work: () => Promise<unknown>, undo?: () => void) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      router.refresh();
    } catch (caught) {
      undo?.();
      setError(commonApiErrorMessage(caught, tErrors));
    } finally {
      setBusy(false);
    }
  };
  const choose = (next: ApplicationStage) => {
    const before = stage;
    setStage(next);
    void run(
      () => adminUpdateApplication(item.id, { stage: next }),
      () => setStage(before),
    );
  };

  return (
    <li className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-lg font-semibold">{item.name}</h3>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted">
            <a href={`mailto:${item.email}`} className={link}>
              {item.email}
            </a>
            {phone.length >= 7 && phone.length <= 16 ? (
              <a href={`tel:${phone}`} className={link}>
                {item.phone}
              </a>
            ) : item.phone ? (
              <span>{item.phone}</span>
            ) : null}
            {linkedin ? (
              <a href={linkedin} target="_blank" rel="noopener noreferrer" className={link}>
                LinkedIn
              </a>
            ) : item.linkedin ? (
              <span className="wrap-anywhere">{item.linkedin}</span>
            ) : null}
            {item.memberId ? (
              <Link href={`/admin/members/${item.memberId}`} className={link}>
                {t('member')}
              </Link>
            ) : null}
            <span>{when}</span>
          </p>
        </div>
        <div role="group" aria-label={t('stageLabel')} className="flex flex-wrap gap-1.5">
          {APPLICATION_STAGES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={stage === value}
              disabled={busy}
              onClick={() => choose(value)}
              className={cn(
                'min-h-9 cursor-pointer rounded-full border px-3.5 text-sm',
                stage === value
                  ? 'border-primary bg-primary font-semibold text-on-primary'
                  : 'border-line-strong text-fg-muted hover:text-fg',
              )}
            >
              {t(`stages.${value}`)}
            </button>
          ))}
        </div>
      </div>
      <details>
        <summary className="inline-flex min-h-9 cursor-pointer items-center font-semibold text-accent">
          {t('answers', { count: item.answers.length })}
        </summary>
        <dl className="mt-3 flex max-w-[75ch] flex-col gap-5">
          {item.answers.map(({ q, a }) => (
            <div key={q} className="flex flex-col gap-1">
              <dt className="text-sm text-fg-muted">{q}</dt>
              <dd className="whitespace-pre-line wrap-anywhere">{a}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex max-w-[75ch] flex-col gap-2">
          <label htmlFor={noteId} className="text-sm font-semibold">
            {t('note')}
          </label>
          <textarea
            id={noteId}
            value={note}
            maxLength={1000}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-control border border-field bg-canvas p-3 focus-visible:border-accent"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={busy || note === saved}
              onClick={() =>
                void run(async () => {
                  await adminUpdateApplication(item.id, { note });
                  setSaved(note);
                })
              }
            >
              {t('saveNote')}
            </Button>
            {confirming ? (
              <>
                <Button
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => void run(() => adminDeleteApplication(item.id))}
                >
                  {t('confirmDelete')}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                  {t('cancel')}
                </Button>
              </>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>
                {t('delete')}
              </Button>
            )}
          </div>
        </div>
      </details>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </li>
  );
}
